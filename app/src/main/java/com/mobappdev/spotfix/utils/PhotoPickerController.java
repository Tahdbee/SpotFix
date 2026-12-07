package com.mobappdev.spotfix.utils;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.view.View;
import android.widget.ImageView;
import android.widget.TextView;
import android.widget.Toast;

import androidx.activity.result.ActivityResult;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.annotation.StringRes;
import androidx.appcompat.app.AppCompatActivity;

import com.google.android.material.dialog.MaterialAlertDialogBuilder;
import com.mobappdev.spotfix.R;
import com.mobappdev.spotfix.data.PhotoHelper;

import java.io.File;
import java.io.IOException;

/**
 * Controls the dashed photo picker box (layout/include_photo_picker.xml):
 * tap -> choose "Take a photo" (camera Intent) or "Choose from gallery" (gallery Intent),
 * then checks the photo (JPG/PNG, max 5 MB) and shows a preview + file name.
 *
 * Must be created in onCreate() (Android requires result launchers to be registered early).
 * No CAMERA permission is needed because we ask the phone's camera app to take the photo.
 */
public class PhotoPickerController {

    private final AppCompatActivity activity;
    private final ImageView ivPreview;
    private final ImageView ivUploadIcon;
    private final TextView tvName;
    private final TextView tvError;

    private final ActivityResultLauncher<Uri> cameraLauncher;
    private final ActivityResultLauncher<Intent> galleryLauncher;

    private File pendingCameraFile;
    private File selectedFile;

    public PhotoPickerController(AppCompatActivity activity, View pickerRoot) {
        this.activity = activity;
        View box = pickerRoot.findViewById(R.id.photo_picker_box);
        ivPreview = pickerRoot.findViewById(R.id.iv_photo_preview);
        ivUploadIcon = pickerRoot.findViewById(R.id.iv_upload_icon);
        tvName = pickerRoot.findViewById(R.id.tv_photo_name);
        tvError = pickerRoot.findViewById(R.id.tv_photo_error);

        cameraLauncher = activity.registerForActivityResult(
                new ActivityResultContracts.TakePicture(), this::onCameraResult);
        galleryLauncher = activity.registerForActivityResult(
                new ActivityResultContracts.StartActivityForResult(), this::onGalleryResult);

        box.setOnClickListener(v -> showChooser());
    }

    /** Local path of the chosen photo, or null if none. */
    public String getSelectedPath() {
        return selectedFile == null ? null : selectedFile.getAbsolutePath();
    }

    /** Shows "Please add a photo" if nothing is picked. Returns true when a photo is picked. */
    public boolean validate() {
        if (selectedFile == null) {
            UiUtils.showError(tvError, R.string.error_photo_required);
            return false;
        }
        return true;
    }

    private void showChooser() {
        CharSequence[] options = {
                activity.getString(R.string.photo_option_camera),
                activity.getString(R.string.photo_option_gallery)
        };
        new MaterialAlertDialogBuilder(activity)
                .setTitle(R.string.photo_choose_title)
                .setItems(options, (dialog, which) -> {
                    if (which == 0) {
                        openCamera();
                    } else {
                        openGallery();
                    }
                })
                .show();
    }

    private void openCamera() {
        try {
            pendingCameraFile = PhotoHelper.createPhotoFile(activity, "jpg");
            cameraLauncher.launch(PhotoHelper.getShareableUri(activity, pendingCameraFile));
        } catch (IOException | ActivityNotFoundException e) {
            Toast.makeText(activity, R.string.error_no_camera, Toast.LENGTH_SHORT).show();
        }
    }

    private void openGallery() {
        Intent intent = new Intent(Intent.ACTION_GET_CONTENT);
        intent.setType("image/*");
        intent.addCategory(Intent.CATEGORY_OPENABLE);
        intent.putExtra(Intent.EXTRA_MIME_TYPES, new String[]{"image/jpeg", "image/png"});
        try {
            galleryLauncher.launch(intent);
        } catch (ActivityNotFoundException e) {
            Toast.makeText(activity, R.string.error_generic, Toast.LENGTH_SHORT).show();
        }
    }

    private void onCameraResult(Boolean success) {
        File file = pendingCameraFile;
        pendingCameraFile = null;
        if (file == null) {
            return;
        }
        if (!Boolean.TRUE.equals(success) || file.length() == 0) {
            //noinspection ResultOfMethodCallIgnored
            file.delete();
            return;
        }
        try {
            PhotoHelper.shrinkJpeg(file);
        } catch (IOException e) {
            rejectFile(file, R.string.error_photo_read);
            return;
        }
        if (!Validator.isAllowedPhotoSize(file.length())) {
            rejectFile(file, R.string.error_photo_size);
            return;
        }
        setSelected(file, file.getName());
    }

    private void onGalleryResult(ActivityResult result) {
        Intent data = result.getData();
        if (result.getResultCode() != Activity.RESULT_OK || data == null || data.getData() == null) {
            return;
        }
        Uri uri = data.getData();
        String mime = PhotoHelper.getMimeType(activity, uri);
        if (!Validator.isAllowedPhotoType(mime)) {
            UiUtils.showError(tvError, R.string.error_photo_type);
            return;
        }
        File file;
        try {
            file = PhotoHelper.copyToAppStorage(activity, uri, "image/png".equals(mime) ? "png" : "jpg");
        } catch (IOException | SecurityException e) {
            UiUtils.showError(tvError, R.string.error_photo_read);
            return;
        }
        if (!Validator.isAllowedPhotoSize(file.length())) {
            rejectFile(file, R.string.error_photo_size);
            return;
        }
        setSelected(file, PhotoHelper.getDisplayName(activity, uri));
    }

    private void rejectFile(File file, @StringRes int errorRes) {
        //noinspection ResultOfMethodCallIgnored
        file.delete();
        UiUtils.showError(tvError, errorRes);
    }

    private void setSelected(File file, String displayName) {
        if (selectedFile != null && !selectedFile.equals(file)) {
            //noinspection ResultOfMethodCallIgnored
            selectedFile.delete(); // replaced by the new photo
        }
        selectedFile = file;
        UiUtils.showError(tvError, 0);
        ivUploadIcon.setVisibility(View.GONE);
        ivPreview.setVisibility(View.VISIBLE);
        PhotoHelper.loadInto(ivPreview, file.getAbsolutePath());
        tvName.setVisibility(View.VISIBLE);
        tvName.setText(displayName);
    }
}
