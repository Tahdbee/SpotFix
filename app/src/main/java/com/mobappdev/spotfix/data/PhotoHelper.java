package com.mobappdev.spotfix.data;

import android.content.Context;
import android.database.Cursor;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Matrix;
import android.media.ExifInterface;
import android.net.Uri;
import android.provider.OpenableColumns;
import android.util.LruCache;
import android.view.ViewGroup;
import android.webkit.MimeTypeMap;
import android.widget.ImageView;

import androidx.core.content.FileProvider;

import com.mobappdev.spotfix.R;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;

/**
 * All photo code in ONE place: saving camera/gallery photos, uploading, and showing them.
 *
 * Photo storage is still TBD (Firebase Storage needs the Blaze plan). Right now photos are only
 * saved on the phone and the local file path is used as the "photoUrl".
 * TODO(Ray): implement uploadPhoto() with the chosen storage, and load http URLs in loadInto()
 *            (e.g. add the Glide library).
 */
public final class PhotoHelper {

    private static final int MAX_STORED_SIDE_PX = 2048;
    private static final int JPEG_QUALITY = 85;

    /** Small memory cache so list thumbnails don't get decoded again on every scroll. */
    private static final LruCache<String, Bitmap> CACHE =
            new LruCache<String, Bitmap>((int) (Runtime.getRuntime().maxMemory() / 1024 / 8)) {
                @Override
                protected int sizeOf(String key, Bitmap value) {
                    return value.getByteCount() / 1024;
                }
            };

    private PhotoHelper() {
    }

    /** Creates an empty file in the app's private "photos" folder. */
    public static File createPhotoFile(Context context, String extension) throws IOException {
        File dir = new File(context.getFilesDir(), "photos");
        if (!dir.exists() && !dir.mkdirs()) {
            throw new IOException("Could not create photos folder");
        }
        return new File(dir, "photo_" + System.currentTimeMillis() + "." + extension);
    }

    /** A content:// Uri the camera app is allowed to write into (see res/xml/file_paths.xml). */
    public static Uri getShareableUri(Context context, File file) {
        return FileProvider.getUriForFile(context, context.getPackageName() + ".fileprovider", file);
    }

    public static String getMimeType(Context context, Uri uri) {
        String type = context.getContentResolver().getType(uri);
        if (type == null) {
            String ext = MimeTypeMap.getFileExtensionFromUrl(uri.toString());
            type = MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext);
        }
        return type;
    }

    public static String getDisplayName(Context context, Uri uri) {
        try (Cursor cursor = context.getContentResolver()
                .query(uri, new String[]{OpenableColumns.DISPLAY_NAME}, null, null, null)) {
            if (cursor != null && cursor.moveToFirst() && !cursor.isNull(0)) {
                return cursor.getString(0);
            }
        } catch (RuntimeException ignored) {
            // fall through to the default below
        }
        return uri.getLastPathSegment();
    }

    /** Copies a picked photo into the app's own storage, so it can still be read later. */
    public static File copyToAppStorage(Context context, Uri uri, String extension) throws IOException {
        File target = createPhotoFile(context, extension);
        try (InputStream in = context.getContentResolver().openInputStream(uri);
             OutputStream out = new FileOutputStream(target)) {
            if (in == null) {
                throw new IOException("Cannot open " + uri);
            }
            byte[] buffer = new byte[8192];
            int read;
            while ((read = in.read(buffer)) != -1) {
                out.write(buffer, 0, read);
            }
        }
        return target;
    }

    /** Makes a camera photo smaller (max 2048 px, JPEG) and fixes its rotation. */
    public static void shrinkJpeg(File file) throws IOException {
        Bitmap bitmap = decodeSampled(file.getAbsolutePath(), MAX_STORED_SIDE_PX);
        if (bitmap == null) {
            throw new IOException("Cannot decode " + file);
        }
        try (OutputStream out = new FileOutputStream(file)) {
            bitmap.compress(Bitmap.CompressFormat.JPEG, JPEG_QUALITY, out);
        }
        bitmap.recycle();
    }

    /**
     * Uploads the photo and returns its URL.
     * TODO(Ray): upload to the chosen storage (Firebase Storage / other) and return the download URL.
     */
    public static void uploadPhoto(Context context, String localPath, DataCallback<String> callback) {
        callback.onSuccess(localPath);
    }

    /** Shows a photo (local path) in an ImageView, or a placeholder icon if there is none. */
    public static void loadInto(ImageView imageView, String pathOrUrl) {
        if (pathOrUrl == null || pathOrUrl.isEmpty() || pathOrUrl.startsWith("http")) {
            // TODO(Ray): load http URLs with Glide once photos are uploaded
            showPlaceholder(imageView);
            return;
        }
        ViewGroup.LayoutParams lp = imageView.getLayoutParams();
        int requestedSize = (lp != null && lp.width > 0)
                ? lp.width
                : imageView.getResources().getDisplayMetrics().widthPixels;

        String key = pathOrUrl + "@" + requestedSize;
        Bitmap bitmap = CACHE.get(key);
        if (bitmap == null) {
            bitmap = decodeSampled(pathOrUrl, requestedSize);
            if (bitmap != null) {
                CACHE.put(key, bitmap);
            }
        }
        if (bitmap == null) {
            showPlaceholder(imageView);
        } else {
            imageView.setScaleType(ImageView.ScaleType.CENTER_CROP);
            imageView.setImageBitmap(bitmap);
        }
    }

    private static void showPlaceholder(ImageView imageView) {
        imageView.setScaleType(ImageView.ScaleType.CENTER_INSIDE);
        imageView.setImageResource(R.drawable.ic_image);
    }

    /** Decodes a file at a reduced size (big camera photos can crash an ImageView). */
    private static Bitmap decodeSampled(String path, int requestedSize) {
        BitmapFactory.Options options = new BitmapFactory.Options();
        options.inJustDecodeBounds = true;
        BitmapFactory.decodeFile(path, options);
        if (options.outWidth <= 0 || options.outHeight <= 0) {
            return null;
        }
        int sample = 1;
        int largest = Math.max(options.outWidth, options.outHeight);
        while (largest / (sample * 2) >= requestedSize) {
            sample *= 2;
        }
        options.inJustDecodeBounds = false;
        options.inSampleSize = sample;
        Bitmap bitmap = BitmapFactory.decodeFile(path, options);
        if (bitmap == null) {
            return null;
        }
        int degrees = readRotation(path);
        if (degrees == 0) {
            return bitmap;
        }
        Matrix matrix = new Matrix();
        matrix.postRotate(degrees);
        Bitmap rotated = Bitmap.createBitmap(bitmap, 0, 0, bitmap.getWidth(), bitmap.getHeight(), matrix, true);
        if (rotated != bitmap) {
            bitmap.recycle();
        }
        return rotated;
    }

    private static int readRotation(String path) {
        try {
            int orientation = new ExifInterface(path)
                    .getAttributeInt(ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL);
            switch (orientation) {
                case ExifInterface.ORIENTATION_ROTATE_90:
                    return 90;
                case ExifInterface.ORIENTATION_ROTATE_180:
                    return 180;
                case ExifInterface.ORIENTATION_ROTATE_270:
                    return 270;
                default:
                    return 0;
            }
        } catch (IOException e) {
            return 0; // e.g. PNG files have no EXIF data
        }
    }
}
