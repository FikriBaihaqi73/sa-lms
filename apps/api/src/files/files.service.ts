import { createReadStream } from "node:fs";
import { access, mkdir, writeFile } from "node:fs/promises";
import * as path from "node:path";
import {
  BadRequestException,
  Injectable,
  NotFoundException,
  StreamableFile,
} from "@nestjs/common";
import { FilesRepository } from "@repo/shared/infrastructure/repository/files.repository";
import type {
  CreateFileDto,
  UpdateFileDto,
} from "@repo/shared/schemas/file.schema";
import { PrismaService } from "../prisma/prisma.service";

export interface UploadedFilePayload {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

const ALLOWED_EXTENSIONS = new Set([
  ".pdf",
  ".doc",
  ".docx",
  ".xls",
  ".xlsx",
  ".zip",
  ".png",
  ".jpg",
  ".jpeg",
]);
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const UPLOADS_ROOT = path.resolve(process.cwd(), "uploads");

@Injectable()
export class FilesService {
  private readonly filesRepository: FilesRepository;

  constructor(private readonly prisma: PrismaService) {
    this.filesRepository = new FilesRepository(this.prisma.client);
  }

  async upload(file: UploadedFilePayload | undefined, uploadedBy?: string) {
    if (!file) {
      throw new BadRequestException("Berkas wajib dipilih.");
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      throw new BadRequestException(
        "Ukuran berkas melebihi batas maksimal 10 MB.",
      );
    }
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      throw new BadRequestException(
        "Format berkas tidak didukung. Gunakan PDF, DOC/DOCX, XLS/XLSX, ZIP, PNG, atau JPG.",
      );
    }

    const baseName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, "_");
    const safeName = `${Date.now()}-${baseName}`;
    const targetDir = path.join(UPLOADS_ROOT, "examination-tasks");
    await mkdir(targetDir, { recursive: true });
    await writeFile(path.join(targetDir, safeName), file.buffer);

    return this.filesRepository.create({
      originalName: file.originalname,
      fileName: safeName,
      filePath: `/uploads/examination-tasks/${safeName}`,
      fileExtension: ext || null,
      mimeType: file.mimetype || "application/octet-stream",
      fileSize: file.size,
      uploadedBy: uploadedBy ?? null,
    });
  }

  async download(id: string) {
    const file = await this.findOne(id);
    const relativePath = file.filePath.replace(/^\/+/, "");
    const resolvedPath = path.resolve(process.cwd(), relativePath);
    if (!resolvedPath.startsWith(UPLOADS_ROOT)) {
      throw new BadRequestException("Lokasi berkas tidak valid.");
    }
    try {
      await access(resolvedPath);
    } catch {
      throw new NotFoundException("Berkas fisik tidak ditemukan di server.");
    }
    return {
      file,
      stream: new StreamableFile(createReadStream(resolvedPath)),
    };
  }

  async findAll(page = 1, limit = 10, search?: string) {
    return this.filesRepository.findAll(page, limit, { search });
  }

  async findOne(id: string) {
    const file = await this.filesRepository.findById(id);
    if (!file) {
      throw new NotFoundException("File not found");
    }
    return file;
  }

  async create(dto: CreateFileDto) {
    return this.filesRepository.create({
      originalName: dto.original_name,
      fileName: dto.file_name,
      filePath: dto.file_path,
      ...(dto.file_extension !== undefined && {
        fileExtension: dto.file_extension,
      }),
      ...(dto.mime_type !== undefined && { mimeType: dto.mime_type }),
      ...(dto.file_size !== undefined && { fileSize: dto.file_size }),
      ...(dto.uploaded_by !== undefined && { uploadedBy: dto.uploaded_by }),
    });
  }

  async update(id: string, dto: UpdateFileDto) {
    await this.findOne(id);

    return this.filesRepository.update(id, {
      ...(dto.original_name !== undefined && {
        originalName: dto.original_name,
      }),
      ...(dto.file_name !== undefined && { fileName: dto.file_name }),
      ...(dto.file_path !== undefined && { filePath: dto.file_path }),
      ...(dto.file_extension !== undefined && {
        fileExtension: dto.file_extension,
      }),
      ...(dto.mime_type !== undefined && { mimeType: dto.mime_type }),
      ...(dto.file_size !== undefined && { fileSize: dto.file_size }),
      ...(dto.uploaded_by !== undefined && { uploadedBy: dto.uploaded_by }),
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.filesRepository.delete(id);
    return { success: true, id };
  }
}
