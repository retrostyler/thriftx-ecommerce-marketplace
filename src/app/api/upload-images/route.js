import { randomUUID } from 'node:crypto';
import sharp from 'sharp';
import { getStorage } from 'firebase-admin/storage';
import { getAdminDb } from '@/lib/firebaseAdmin';
import { actorFor, apiError, ApiError, limitActor } from '@/lib/apiSecurity';
export async function POST(request) {
  try {
    const actor = await actorFor(request);
    const db = getAdminDb();
    const profile = (await db.collection('users').doc(actor.uid).get()).data();
    if (!actor.admin && profile?.role !== 'seller') throw new ApiError(403, 'Seller access required');
    await limitActor(actor, 'image_upload', 10, 60000);
    if (Number(request.headers.get('content-length')) > 26 * 1024 * 1024) throw new ApiError(413, 'Upload too large');
    const form = await request.formData();
    const uploads = form.getAll('images');
    if (!uploads.length || uploads.length > 5 || uploads.some(f => typeof f === 'string' || !['image/jpeg','image/png','image/webp'].includes(f.type) || f.size > 5 * 1024 * 1024))
      throw new ApiError(400, 'Upload 1–5 JPEG, PNG or WebP images, each at most 5 MB');
    if (!process.env.FIREBASE_STORAGE_BUCKET) throw new ApiError(503, 'Image storage not configured');
    const bucket = getStorage().bucket(process.env.FIREBASE_STORAGE_BUCKET);
    const images = await Promise.all(uploads.map(async f => {
      try { return await sharp(Buffer.from(await f.arrayBuffer()), { limitInputPixels: 20000000 }).resize(800,800,{fit:'inside',withoutEnlargement:true}).webp({quality:80}).toBuffer(); }
      catch { throw new ApiError(400,'Invalid image'); }
    }));
    const urls = [];
    for (const image of images) {
      const path = 'products/' + actor.uid + '/' + randomUUID() + '.webp';
      const token = randomUUID();
      await bucket.file(path).save(image, { resumable: false, metadata: { contentType:'image/webp', metadata:{ firebaseStorageDownloadTokens: token } } });
      urls.push('https://firebasestorage.googleapis.com/v0/b/' + encodeURIComponent(bucket.name) + '/o/' + encodeURIComponent(path) + '?alt=media&token=' + token);
    }
    return Response.json({ urls });
  } catch (error) { return apiError(error); }
}
