import { BadRequestException, NotFoundException } from "@nestjs/common";
import { FilesRepository } from "@repo/shared/infrastructure/repository/files.repository";
import type { PrismaService } from "../prisma/prisma.service";
import { FilesService } from "./files.service";

jest.mock("../prisma/prisma.service", () => ({
  PrismaService: class PrismaService {},
}));

describe("FilesService", () => {
  let service: FilesService;

  beforeEach(() => {
    service = new FilesService({} as PrismaService);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("forwards pagination and search to the repository", async () => {
    const result = {
      data: [],
      meta: { totalData: 0, totalPages: 0, currentPage: 2, perPage: 10 },
    };
    const findAll = jest
      .spyOn(FilesRepository.prototype, "findAll")
      .mockResolvedValue(result);

    await expect(service.findAll(2, 10, "report")).resolves.toEqual(result);
    expect(findAll).toHaveBeenCalledWith(2, 10, { search: "report" });
  });

  it("rejects a missing file", async () => {
    jest.spyOn(FilesRepository.prototype, "findById").mockResolvedValue(null);

    await expect(service.findOne("missing-id")).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it("creates a file record and returns JSON-serializable fileSize", async () => {
    const createSpy = jest
      .spyOn(FilesRepository.prototype, "create")
      .mockResolvedValue({
        id: "file-1",
        originalName: "soal.pdf",
        fileName: "soal.pdf",
        filePath: "/uploads/soal.pdf",
        fileExtension: ".pdf",
        mimeType: "application/pdf",
        fileSize: 2048,
        uploadedBy: null,
        uploader: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        deletedAt: null,
      });

    const created = await service.create({
      original_name: "soal.pdf",
      file_name: "soal.pdf",
      file_path: "/uploads/soal.pdf",
      file_extension: ".pdf",
      mime_type: "application/pdf",
      file_size: 2048,
    });

    expect(createSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        originalName: "soal.pdf",
        fileSize: 2048,
      }),
    );
    expect(typeof created.fileSize).toBe("number");
    expect(() => JSON.stringify(created)).not.toThrow();
  });

  it("rejects missing upload or unsupported file extension", async () => {
    await expect(service.upload(undefined, "user-1")).rejects.toBeInstanceOf(
      BadRequestException,
    );
    await expect(
      service.upload(
        {
          originalname: "script.exe",
          mimetype: "application/x-msdownload",
          size: 100,
          buffer: Buffer.from("abc"),
        },
        "user-1",
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
