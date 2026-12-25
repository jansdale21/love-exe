import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError, apiDelete, apiGet, apiPatch, apiPost } from "@/lib/api";

// Mirrors backend/models/photos.py — keep in sync.
export type Uploader = "Player One" | "Player Two";

export interface Photo {
  id: string;
  url: string;
  caption: string;
  favorite: boolean;
  order: number;
  uploaded_by: Uploader;
  original_filename: string;
  content_type: string;
  size: number;
  created_at: string;
  /** When the photo was taken (from the device file timestamp), if known. */
  taken_at: string | null;
}

export interface PhotoUpdate {
  caption?: string;
  favorite?: boolean;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

interface PhotoUploadSignature {
  id: string;
  cloud_name: string;
  api_key: string;
  timestamp: number;
  public_id: string;
  overwrite: boolean;
  signature: string;
}

export const PHOTOS_KEY = ["photos"] as const;

export function usePhotos() {
  return useQuery({ queryKey: PHOTOS_KEY, queryFn: () => apiGet<Photo[]>("/photos"), staleTime: 30_000 });
}

export function errorMessage(err: unknown, fallback = "Something went wrong. Please try again."): string {
  if (err instanceof ApiError) {
    const body = err.body as { detail?: unknown } | null;
    if (body && typeof body.detail === "string") return body.detail;
  }
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

/** Downscale big photos on the device before upload (keeps uploads fast and under limits). */
export async function compressImage(file: File, maxSide = 2048, quality = 0.88): Promise<Blob> {
  if (file.type === "image/gif") return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && file.size < 3 * 1024 * 1024) {
      bitmap.close();
      return file;
    }
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", quality));
    return blob ?? file;
  } catch {
    return file;
  }
}

export function useUploadPhoto() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ file, uploadedBy }: { file: File; uploadedBy: Uploader }) => {
      const blob = await compressImage(file);
      const name = blob === file ? file.name : file.name.replace(/\.[^.]+$/, "") + ".jpg";
      if (blob.size > 15 * 1024 * 1024) {
        throw new Error("Photo is too large (max 15 MB)");
      }

      const signature = await apiPost<PhotoUploadSignature>("/photos/upload-signature", {});
      const form = new FormData();
      form.append("file", blob, name);
      form.append("api_key", signature.api_key);
      form.append("timestamp", String(signature.timestamp));
      form.append("public_id", signature.public_id);
      form.append("overwrite", String(signature.overwrite));
      form.append("signature", signature.signature);

      const cloudinaryResponse = await fetch(
        `https://api.cloudinary.com/v1_1/${encodeURIComponent(signature.cloud_name)}/image/upload`,
        { method: "POST", body: form },
      );
      const payload: unknown = await cloudinaryResponse.json().catch(() => null);
      const result = isRecord(payload) ? payload : {};

      if (!cloudinaryResponse.ok) {
        const cloudinaryError = isRecord(result.error) ? result.error : {};
        const detail =
          typeof cloudinaryError.message === "string"
            ? cloudinaryError.message
            : "Cloudinary upload failed. Please try again.";
        throw new ApiError(cloudinaryResponse.status, { detail });
      }
      if (result.public_id !== signature.public_id) {
        throw new Error("Cloudinary returned an unexpected photo identifier.");
      }

      return apiPost<Photo>("/photos", {
        id: signature.id,
        original_filename: name,
        uploaded_by: uploadedBy,
        taken_at: file.lastModified ? new Date(file.lastModified).toISOString() : null,
      });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: PHOTOS_KEY }),
  });
}

export function useUpdatePhoto() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...body }: PhotoUpdate & { id: string }) => apiPatch<Photo>(`/photos/${id}`, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: PHOTOS_KEY }),
  });
}

export function useReorderPhotos() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (ids: string[]) => apiPost<Photo[]>("/photos/reorder", { ids }),
    onSuccess: (data) => qc.setQueryData(PHOTOS_KEY, data),
  });
}

export function useDeletePhoto() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiDelete<{ ok: boolean }>(`/photos/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: PHOTOS_KEY }),
  });
}
