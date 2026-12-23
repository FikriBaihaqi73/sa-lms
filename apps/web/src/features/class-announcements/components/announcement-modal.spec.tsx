import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import {
  deleteClassAnnouncement,
  getClassAnnouncements,
} from "../api/classAnnouncements";
import { ClassAnnouncementsPage } from "./ClassAnnouncementsPage";

vi.mock("../api/classAnnouncements", () => ({
  getClassAnnouncements: vi.fn(),
  getClassOptions: async () => [{ id: "class", name: "IPA" }],
  getClassAnnouncementStats: async () => ({ total: 1 }),
  deleteClassAnnouncement: vi.fn(),
}));
function deferred() {
  let resolve!: () => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<void>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}
const item = {
  id: "one",
  title: "Ujian",
  classId: "class",
  class: { id: "class", name: "IPA" },
  content: null,
  createdAt: "2026-01-01",
};
const result = {
  data: [item],
  meta: { currentPage: 1, totalPages: 1, totalData: 1, perPage: 6 },
};
afterEach(() => {
  cleanup();
  vi.resetAllMocks();
  vi.unstubAllGlobals();
});
function renderPage() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <ClassAnnouncementsPage />
    </QueryClientProvider>,
  );
}
async function openDialog(name: string) {
  vi.mocked(getClassAnnouncements).mockResolvedValue(result);
  renderPage();
  await screen.findByText("Ujian");
  const trigger = screen.getByRole("button", { name });
  trigger.focus();
  fireEvent.click(trigger);
  const dialog = await screen.findByRole(
    name === "Hapus" ? "alertdialog" : "dialog",
  );
  return { dialog, trigger };
}
it.each([
  "Tambah Pengumuman",
  "Ubah",
  "Hapus",
])("centers %s in a body portal and restores focus", async (name) => {
  const { dialog, trigger } = await openDialog(name);
  const overlay = dialog.parentElement;
  expect(overlay?.parentElement).toBe(document.body);
  expect(overlay?.className.split(" ")).toEqual(
    expect.arrayContaining([
      "fixed",
      "inset-0",
      "flex",
      "items-center",
      "justify-center",
    ]),
  );
  expect(dialog.className).not.toContain("translate");
  expect(dialog.contains(document.activeElement)).toBe(true);
  fireEvent.keyDown(document, { key: "Escape" });
  await waitFor(() => expect(document.activeElement).toBe(trigger));
});
it("locks deletion during the request and keeps the card on failure", async () => {
  const request = deferred();
  vi.mocked(deleteClassAnnouncement).mockReturnValue(request.promise);
  const { dialog } = await openDialog("Hapus");
  const button = within(dialog).getByRole("button", { name: "Hapus" });
  fireEvent.click(button);
  await waitFor(() => expect(button.hasAttribute("disabled")).toBe(true));
  fireEvent.keyDown(document, { key: "Escape" });
  expect(dialog.dataset.state).toBe("open");
  request.reject(new Error("offline"));
  await within(dialog).findByRole("alert");
  expect(screen.getByText("Ujian").isConnected).toBe(true);
  expect(button.hasAttribute("disabled")).toBe(false);
  expect(getClassAnnouncements).toHaveBeenCalledTimes(1);
});
it("only starts the card exit after confirmation and waits for it to finish", async () => {
  const request = deferred();
  const exit = deferred();
  vi.mocked(deleteClassAnnouncement).mockReturnValue(request.promise);
  const { dialog } = await openDialog("Hapus");
  const card = screen.getByText("Ujian").closest("article");
  const animate = vi.fn(() => ({ finished: exit.promise }));
  Object.defineProperty(card, "animate", { value: animate });
  fireEvent.click(within(dialog).getByRole("button", { name: "Hapus" }));
  await waitFor(() => expect(deleteClassAnnouncement).toHaveBeenCalled());
  expect(animate).not.toHaveBeenCalled();
  vi.mocked(getClassAnnouncements).mockResolvedValue({
    data: [],
    meta: { ...result.meta, totalData: 0 },
  });
  request.resolve();
  await waitFor(() => expect(animate).toHaveBeenCalledOnce());
  expect(dialog.isConnected).toBe(false);
  expect(card?.isConnected).toBe(true);
  exit.resolve();
  await screen.findByText("Belum ada pengumuman kelas");
});

it("returns to page one after deleting the last card on page two", async () => {
  const first = Array.from({ length: 6 }, (_, i) => ({
    ...item,
    id: String(i),
    title: `Kelas ${i}`,
  }));
  let total = 7;
  vi.mocked(getClassAnnouncements).mockImplementation(async ({ page }) => ({
    data: page === 1 ? first : total === 7 ? [item] : [],
    meta: {
      ...result.meta,
      totalData: total,
      totalPages: Math.ceil(total / 6),
      currentPage: page,
    },
  }));
  vi.mocked(deleteClassAnnouncement).mockImplementation(async () => {
    total = 6;
  });
  renderPage();
  fireEvent.click(await screen.findByRole("button", { name: "Selanjutnya" }));
  await screen.findByText("Ujian");
  fireEvent.click(screen.getByRole("button", { name: "Hapus" }));
  fireEvent.click(
    within(await screen.findByRole("alertdialog")).getByRole("button", {
      name: "Hapus",
    }),
  );
  await screen.findByText("Menampilkan 1–6 dari 6 pengumuman");
  expect(screen.queryByText("Ujian")).toBeNull();
  expect(screen.queryByRole("navigation")).toBeNull();
});
