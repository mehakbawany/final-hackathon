import mongoose from 'mongoose';
import File from '../models/File.js';
import { ApiError, asyncHandler } from '../utils/helpers.js';

export const getFile = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new ApiError(404, 'File not found');
  const f = await File.findById(req.params.id).lean();
  if (!f) throw new ApiError(404, 'File not found');
  res.set({ 'Content-Type': f.mime, 'Cache-Control': 'public, max-age=604800, immutable', 'X-Content-Type-Options': 'nosniff' });
  res.send(Buffer.from(f.data.buffer || f.data));
});

// Placeholder "documents" used by the seeded pending providers (so the admin can open something).
const docSvg = (title) => `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400"><rect width="640" height="400" rx="18" fill="#FFF6DD" stroke="#17130F" stroke-width="4"/><rect x="24" y="24" width="120" height="150" fill="#FFB81C" stroke="#17130F" stroke-width="3"/><text x="170" y="70" font-family="monospace" font-size="26" font-weight="bold">${title}</text><text x="170" y="110" font-family="monospace" font-size="18">SYNTHETIC SAMPLE DOCUMENT</text><text x="170" y="145" font-family="monospace" font-size="16">Not a real ID · FemHack 2026</text><rect x="24" y="210" width="592" height="14" fill="#17130F" opacity=".12"/><rect x="24" y="240" width="480" height="14" fill="#17130F" opacity=".12"/><rect x="24" y="270" width="540" height="14" fill="#17130F" opacity=".12"/></svg>`;

export const sample = (req, res) => {
  const title = req.params.name === 'certificate.svg' ? 'CERTIFICATE (sample)' : 'CNIC (sample)';
  res.set({ 'Content-Type': 'image/svg+xml', 'Cache-Control': 'public, max-age=86400', 'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'" });
  res.send(docSvg(title));
};
