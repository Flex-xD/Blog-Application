import streamifier from "streamifier";
import cloudinary from "../config/cloudinary";

export interface UploadedImage {
    secure_url: string;
    public_id: string;
    width?: number;
    height?: number;
    format?: string;
}

/**
 * Uploads an in-memory file buffer to Cloudinary.
 *
 * Multer keeps the upload in memory, so it has to be piped into Cloudinary's
 * upload stream rather than passed a filesystem path.
 */
export function uploadBufferToCloudinary(
    fileBuffer: Buffer,
    filename?: string,
    folder = process.env.CLOUDINARY_FOLDER || "blogs"
): Promise<UploadedImage> {
    return new Promise((resolve, reject) => {
        const upload = cloudinary.uploader.upload_stream(
            {
                folder,
                resource_type: "image",
                filename_override: filename,
                unique_filename: true,
                overwrite: false,
            },
            (err, result) => {
                if (err || !result) return reject(err || new Error("No result from Cloudinary"));
                resolve({
                    secure_url: result.secure_url,
                    public_id: result.public_id,
                    width: result.width,
                    height: result.height,
                    format: result.format,
                });
            }
        );

        streamifier.createReadStream(fileBuffer).pipe(upload);
    });
}

/**
 * Best-effort delete of a stored asset.
 *
 * A failed cleanup must not fail the request that triggered it: the database
 * row is already gone or replaced, so the orphan is logged instead of thrown.
 */
export async function destroyCloudinaryImage(publicId: string): Promise<void> {
    try {
        await cloudinary.uploader.destroy(publicId);
    } catch (error) {
        console.error("Error deleting from Cloudinary:", error);
    }
}
