package com.mobappdev.spotfix.activities;

import android.os.Bundle;
import android.widget.TextView;
import android.widget.Toast;

import androidx.appcompat.app.AppCompatActivity;

import com.google.android.material.button.MaterialButton;
import com.google.android.material.textfield.TextInputEditText;
import com.mobappdev.spotfix.R;
import com.mobappdev.spotfix.data.AuthHelper;
import com.mobappdev.spotfix.data.DataCallback;
import com.mobappdev.spotfix.data.PhotoHelper;
import com.mobappdev.spotfix.data.ReportHelper;
import com.mobappdev.spotfix.models.Report;
import com.mobappdev.spotfix.models.User;
import com.mobappdev.spotfix.utils.Constants;
import com.mobappdev.spotfix.utils.NavHelper;
import com.mobappdev.spotfix.utils.PhotoPickerController;
import com.mobappdev.spotfix.utils.UiUtils;

/** Technician completion form: proof photo (required) + repair note (optional). */
public class CompleteReportActivity extends AppCompatActivity {

    private String reportId;
    private TextInputEditText etNote;
    private MaterialButton btnComplete;
    private PhotoPickerController photoPicker;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        User user = AuthHelper.get().getCurrentUser();
        reportId = getIntent().getStringExtra(Constants.EXTRA_REPORT_ID);
        if (user == null || !user.isTechnician() || reportId == null) {
            finish();
            return;
        }
        setContentView(R.layout.activity_complete_report);
        UiUtils.setupEdgeToEdge(this, findViewById(R.id.root));
        UiUtils.bindHeader(this, user);
        UiUtils.setAccentTitle(findViewById(R.id.tv_screen_title), R.string.complete_title, R.string.complete_title_accent);

        etNote = findViewById(R.id.et_note);
        btnComplete = findViewById(R.id.btn_mark_complete);
        photoPicker = new PhotoPickerController(this, findViewById(R.id.photo_picker));

        findViewById(R.id.tv_back).setOnClickListener(v -> finish());
        btnComplete.setOnClickListener(v -> attemptComplete());

        // Show which report this is
        TextView tvSubtitle = findViewById(R.id.tv_complete_subtitle);
        ReportHelper.get().getReport(reportId, new DataCallback<Report>() {
            @Override
            public void onSuccess(Report report) {
                if (isFinishing()) return;
                tvSubtitle.setText(getString(R.string.card_title_format, report.getCategory(), report.getLocation()));
            }

            @Override
            public void onError(int messageRes) {
                if (isFinishing()) return;
                Toast.makeText(CompleteReportActivity.this, messageRes, Toast.LENGTH_SHORT).show();
                finish();
            }
        });
    }

    private void attemptComplete() {
        if (!photoPicker.validate()) return;
        String note = etNote.getText() == null ? "" : etNote.getText().toString().trim();

        UiUtils.setLoading(btnComplete, true, R.string.btn_mark_complete);
        PhotoHelper.uploadPhoto(this, photoPicker.getSelectedPath(), new DataCallback<String>() {
            @Override
            public void onSuccess(String proofUrl) {
                ReportHelper.get().updateStatus(reportId, Constants.STATUS_COMPLETED, note, proofUrl,
                        new DataCallback<Report>() {
                            @Override
                            public void onSuccess(Report report) {
                                if (isFinishing()) return;
                                Toast.makeText(CompleteReportActivity.this, R.string.report_completed, Toast.LENGTH_SHORT).show();
                                finish(); // back to the detail screen, which refreshes in onResume()
                            }

                            @Override
                            public void onError(int messageRes) {
                                showError(messageRes);
                            }
                        });
            }

            @Override
            public void onError(int messageRes) {
                showError(messageRes);
            }
        });
    }

    private void showError(int messageRes) {
        if (isFinishing()) return;
        UiUtils.setLoading(btnComplete, false, R.string.btn_mark_complete);
        Toast.makeText(this, messageRes, Toast.LENGTH_SHORT).show();
    }
}
