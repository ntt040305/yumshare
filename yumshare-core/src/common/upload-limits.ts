// Multer keeps uploads in RAM; Render free has 512MB, so reject big files before they are buffered.
export const IMAGE_UPLOAD = { limits: { fileSize: 10 * 1024 * 1024 } };
export const VIDEO_UPLOAD = { limits: { fileSize: 50 * 1024 * 1024 } };
