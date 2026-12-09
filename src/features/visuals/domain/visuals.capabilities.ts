/**
 * Upload capabilities of a Visuals deployment. They decide HOW a video is uploaded and its size limit;
 * they never decide WHICH media types (video / image) a project supports - every project has both.
 */
export type VisualUploadCapabilities = {
  /** Videos are sent in 8 MiB chunks through the BFF (large-video pipeline) instead of one direct request. */
  chunkedVideo: boolean;
  maxVideoBytes: number;
  /** Whether a title must be provided (a project-level content rule, unrelated to media types). */
  titleRequired: boolean;
};

export const maxDirectVideoUploadBytes = 200 * 1024 * 1024;
export const maxChunkedVideoUploadBytes = 3 * 1024 * 1024 * 1024;

export const directUploadCapabilities: VisualUploadCapabilities = {
  chunkedVideo: false,
  maxVideoBytes: maxDirectVideoUploadBytes,
  titleRequired: true,
};

export const chunkedUploadCapabilities: VisualUploadCapabilities = {
  chunkedVideo: true,
  maxVideoBytes: maxChunkedVideoUploadBytes,
  titleRequired: false,
};

/** Single mapping from the deployment's large-video capability to the capability set. */
export function visualUploadCapabilities(chunkedVideo: boolean): VisualUploadCapabilities {
  return chunkedVideo ? chunkedUploadCapabilities : directUploadCapabilities;
}
