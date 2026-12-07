package com.mobappdev.spotfix.activities;

import android.content.Intent;
import android.os.Bundle;
import android.view.View;
import android.widget.ImageView;
import android.widget.TextView;
import android.widget.Toast;

import androidx.appcompat.app.AppCompatActivity;
import androidx.core.content.ContextCompat;

import com.google.android.material.button.MaterialButton;
import com.mobappdev.spotfix.R;
import com.mobappdev.spotfix.data.AuthHelper;
import com.mobappdev.spotfix.data.DataCallback;
import com.mobappdev.spotfix.data.PhotoHelper;
import com.mobappdev.spotfix.data.ReportHelper;
import com.mobappdev.spotfix.models.Report;
import com.mobappdev.spotfix.models.User;
import com.mobappdev.spotfix.utils.Constants;
import com.mobappdev.spotfix.utils.NavHelper;
import com.mobappdev.spotfix.utils.UiUtils;

/**
 * Report detail, used by BOTH roles (role-based UI):
 * - Reporter:   bottom nav, "Back to history", NO status buttons.
 * - Technician: reporter name + contact, "Start Repair" / "Mark as Completed" buttons.
 * ReportHelper.updateStatus() also checks the role, so hiding the buttons is not the only protection.
 */
public class ReportDetailActivity extends AppCompatActivity {

    private String reportId;
    private boolean isTechnician;

    private TextView tvTitle;
    private TextView tvSubtitle;
    private TextView tvId;
    private TextView tvStatus;
    private TextView tvDescription;
    private ImageView ivPhoto;
    private View cardTechnician;
    private TextView tvTechnicianNote;
    private ImageView ivProofPhoto;
    private MaterialButton btnStartRepair;
    private MaterialButton btnMarkCompleted;
    private View[] stepDots;
    private View[] stepLines;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        User user = AuthHelper.get().getCurrentUser();
        reportId = getIntent().getStringExtra(Constants.EXTRA_REPORT_ID);
        if (user == null) {
            NavHelper.openLogin(this);
            return;
        }
        if (reportId == null) {
            Toast.makeText(this, R.string.error_report_not_found, Toast.LENGTH_SHORT).show();
            finish();
            return;
        }
        isTechnician = user.isTechnician();

        setContentView(R.layout.activity_report_detail);
        UiUtils.setupEdgeToEdge(this, findViewById(R.id.root));
        UiUtils.bindHeader(this, user);

        tvTitle = findViewById(R.id.tv_detail_title);
        tvSubtitle = findViewById(R.id.tv_detail_subtitle);
        tvId = findViewById(R.id.tv_detail_id);
        tvStatus = findViewById(R.id.tv_detail_status);
        tvDescription = findViewById(R.id.tv_detail_description);
        ivPhoto = findViewById(R.id.iv_detail_photo);
        cardTechnician = findViewById(R.id.card_technician);
        tvTechnicianNote = findViewById(R.id.tv_technician_note);
        ivProofPhoto = findViewById(R.id.iv_proof_photo);
        btnStartRepair = findViewById(R.id.btn_start_repair);
        btnMarkCompleted = findViewById(R.id.btn_mark_completed);
        stepDots = new View[]{findViewById(R.id.step_dot_1), findViewById(R.id.step_dot_2), findViewById(R.id.step_dot_3)};
        stepLines = new View[]{findViewById(R.id.step_line_1), findViewById(R.id.step_line_2)};

        TextView tvBack = findViewById(R.id.tv_back);
        tvBack.setText(isTechnician ? R.string.back_to_reports : R.string.back_to_history);
        tvBack.setOnClickListener(v -> finish());

        TextView tvCardTitle = findViewById(R.id.tv_card_title);
        tvCardTitle.setText(isTechnician ? R.string.card_report : R.string.card_my_report);

        // Role-based UI
        findViewById(R.id.row_reporter).setVisibility(isTechnician ? View.VISIBLE : View.GONE);
        findViewById(R.id.row_contact).setVisibility(isTechnician ? View.VISIBLE : View.GONE);
        View bottomNav = findViewById(R.id.bottom_nav);
        if (isTechnician) {
            bottomNav.setVisibility(View.GONE);
        } else {
            bottomNav.setVisibility(View.VISIBLE);
            NavHelper.setupReporterNav(this, findViewById(R.id.bottom_nav), R.id.nav_history, false);
        }
        btnStartRepair.setVisibility(View.GONE);
        btnMarkCompleted.setVisibility(View.GONE);

        btnStartRepair.setOnClickListener(v -> startRepair());
        btnMarkCompleted.setOnClickListener(v -> {
            Intent intent = new Intent(this, CompleteReportActivity.class);
            intent.putExtra(Constants.EXTRA_REPORT_ID, reportId);
            startActivity(intent);
        });
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (tvTitle != null) loadReport(); // refresh after the completion form
    }

    private void loadReport() {
        ReportHelper.get().getReport(reportId, new DataCallback<Report>() {
            @Override
            public void onSuccess(Report report) {
                if (isFinishing()) return;
                bind(report);
            }

            @Override
            public void onError(int messageRes) {
                if (isFinishing()) return;
                Toast.makeText(ReportDetailActivity.this, messageRes, Toast.LENGTH_SHORT).show();
                finish();
            }
        });
    }

    private void bind(Report report) {
        tvTitle.setText(report.getCategory());
        tvSubtitle.setText(report.getLocation());
        tvId.setText(UiUtils.reportLabel(this, report.getId()));
        UiUtils.bindStatus(tvStatus, report.getStatus());
        bindStepper(report.getStatus());

        UiUtils.bindInfoRow(findViewById(R.id.row_urgency), R.string.label_urgency,
                UiUtils.urgencyLabel(this, report.getUrgency()));
        UiUtils.bindInfoRow(findViewById(R.id.row_reported), R.string.label_reported,
                UiUtils.formatDate(report.getCreatedAt()));
        UiUtils.bindInfoRow(findViewById(R.id.row_reporter), R.string.label_reporter, report.getReporterName());
        UiUtils.bindInfoRow(findViewById(R.id.row_contact), R.string.label_contact, report.getReporterEmail());
        tvDescription.setText(report.getDescription());
        PhotoHelper.loadInto(ivPhoto, report.getPhotoUrl());

        boolean completed = Constants.STATUS_COMPLETED.equals(report.getStatus());
        cardTechnician.setVisibility(completed ? View.VISIBLE : View.GONE);
        if (completed) {
            String note = report.getTechnicianNote();
            if (note == null || note.trim().isEmpty()) {
                tvTechnicianNote.setText(R.string.no_note);
            } else {
                tvTechnicianNote.setText(note);
            }
            PhotoHelper.loadInto(ivProofPhoto, report.getProofPhotoUrl());
            // TODO(Ray): technician name + completed date are in the Figma but not in the data contract yet
        }

        // Status buttons: technicians only, and only the NEXT step is shown
        if (isTechnician) {
            btnStartRepair.setVisibility(Constants.STATUS_SUBMITTED.equals(report.getStatus()) ? View.VISIBLE : View.GONE);
            btnMarkCompleted.setVisibility(Constants.STATUS_IN_PROGRESS.equals(report.getStatus()) ? View.VISIBLE : View.GONE);
        }
    }

    /** Sent -> In progress -> Done. Reached steps get a filled navy dot and solid line. */
    private void bindStepper(String status) {
        int reached = 0;
        if (Constants.STATUS_IN_PROGRESS.equals(status)) reached = 1;
        if (Constants.STATUS_COMPLETED.equals(status)) reached = 2;

        for (int i = 0; i < stepDots.length; i++) {
            stepDots[i].setBackgroundResource(i <= reached ? R.drawable.bg_step_dot_done : R.drawable.bg_step_dot_todo);
        }
        for (int i = 0; i < stepLines.length; i++) {
            stepLines[i].setBackgroundColor(ContextCompat.getColor(this,
                    i + 1 <= reached ? R.color.deep_navy : R.color.hairline));
        }
    }

    private void startRepair() {
        UiUtils.setLoading(btnStartRepair, true, R.string.btn_start_repair);
        ReportHelper.get().updateStatus(reportId, Constants.STATUS_IN_PROGRESS, null, null,
                new DataCallback<Report>() {
                    @Override
                    public void onSuccess(Report report) {
                        if (isFinishing()) return;
                        UiUtils.setLoading(btnStartRepair, false, R.string.btn_start_repair);
                        Toast.makeText(ReportDetailActivity.this, R.string.status_updated, Toast.LENGTH_SHORT).show();
                        bind(report);
                    }

                    @Override
                    public void onError(int messageRes) {
                        if (isFinishing()) return;
                        UiUtils.setLoading(btnStartRepair, false, R.string.btn_start_repair);
                        Toast.makeText(ReportDetailActivity.this, messageRes, Toast.LENGTH_SHORT).show();
                    }
                });
    }
}
