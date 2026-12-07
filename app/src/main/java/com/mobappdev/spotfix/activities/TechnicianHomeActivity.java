package com.mobappdev.spotfix.activities;

import android.content.Intent;
import android.os.Bundle;
import android.view.View;
import android.widget.TextView;
import android.widget.Toast;

import androidx.appcompat.app.AppCompatActivity;
import androidx.recyclerview.widget.LinearLayoutManager;
import androidx.recyclerview.widget.RecyclerView;

import com.google.android.material.chip.Chip;
import com.google.android.material.chip.ChipGroup;
import com.mobappdev.spotfix.R;
import com.mobappdev.spotfix.adapters.ReportAdapter;
import com.mobappdev.spotfix.data.AuthHelper;
import com.mobappdev.spotfix.data.DataCallback;
import com.mobappdev.spotfix.data.ReportHelper;
import com.mobappdev.spotfix.models.Report;
import com.mobappdev.spotfix.models.User;
import com.mobappdev.spotfix.utils.Constants;
import com.mobappdev.spotfix.utils.NavHelper;
import com.mobappdev.spotfix.utils.UiUtils;

import java.util.ArrayList;
import java.util.List;

/** Technician home: every report, most urgent first; "submitted" ones are highlighted. */
public class TechnicianHomeActivity extends AppCompatActivity {

    private List<Report> allReports = new ArrayList<>();
    private ReportAdapter adapter;
    private ChipGroup chipGroup;
    private Chip chipAll;
    private Chip chipSent;
    private Chip chipInProgress;
    private Chip chipDone;
    private TextView tvEmpty;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        User user = AuthHelper.get().getCurrentUser();
        if (user == null || !user.isTechnician()) {
            NavHelper.openLogin(this);
            return;
        }
        setContentView(R.layout.activity_technician_home);
        UiUtils.setupEdgeToEdge(this, findViewById(R.id.root));
        UiUtils.bindHeader(this, user);
        UiUtils.setAccentTitle(findViewById(R.id.tv_screen_title), R.string.tech_home_title, R.string.tech_home_title_accent);

        tvEmpty = findViewById(R.id.tv_empty);
        chipGroup = findViewById(R.id.chip_group);
        chipAll = findViewById(R.id.chip_all);
        chipSent = findViewById(R.id.chip_sent);
        chipInProgress = findViewById(R.id.chip_in_progress);
        chipDone = findViewById(R.id.chip_done);
        updateChipCounts();

        RecyclerView rv = findViewById(R.id.rv_reports);
        rv.setLayoutManager(new LinearLayoutManager(this));
        adapter = new ReportAdapter(ReportAdapter.MODE_TECHNICIAN, this::openDetail);
        rv.setAdapter(adapter);

        chipGroup.setOnCheckedStateChangeListener((group, checkedIds) -> applyFilter());
        findViewById(R.id.btn_logout).setOnClickListener(v -> {
            AuthHelper.get().logout();
            NavHelper.openLogin(this);
        });
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (adapter != null) loadReports();
    }

    private void loadReports() {
        ReportHelper.get().getAllReports(new DataCallback<List<Report>>() {
            @Override
            public void onSuccess(List<Report> result) {
                if (isFinishing()) return;
                allReports = result;
                updateChipCounts();
                applyFilter();
            }

            @Override
            public void onError(int messageRes) {
                if (isFinishing()) return;
                Toast.makeText(TechnicianHomeActivity.this, messageRes, Toast.LENGTH_SHORT).show();
            }
        });
    }

    private void updateChipCounts() {
        chipAll.setText(getString(R.string.filter_all, allReports.size()));
        chipSent.setText(getString(R.string.filter_sent,
                ReportHelper.countByStatus(allReports, Constants.STATUS_SUBMITTED)));
        chipInProgress.setText(getString(R.string.filter_in_progress,
                ReportHelper.countByStatus(allReports, Constants.STATUS_IN_PROGRESS)));
        chipDone.setText(getString(R.string.filter_completed,
                ReportHelper.countByStatus(allReports, Constants.STATUS_COMPLETED)));
    }

    private void applyFilter() {
        int checked = chipGroup.getCheckedChipId();
        List<Report> shown;
        if (checked == R.id.chip_sent) {
            shown = ReportHelper.filterByStatus(allReports, Constants.STATUS_SUBMITTED);
        } else if (checked == R.id.chip_in_progress) {
            shown = ReportHelper.filterByStatus(allReports, Constants.STATUS_IN_PROGRESS);
        } else if (checked == R.id.chip_done) {
            shown = ReportHelper.filterByStatus(allReports, Constants.STATUS_COMPLETED);
        } else {
            shown = allReports;
        }
        adapter.submitList(shown);
        tvEmpty.setVisibility(shown.isEmpty() ? View.VISIBLE : View.GONE);
    }

    private void openDetail(Report report) {
        Intent intent = new Intent(this, ReportDetailActivity.class);
        intent.putExtra(Constants.EXTRA_REPORT_ID, report.getId());
        startActivity(intent);
    }
}
