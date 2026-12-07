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

/** Reporter Home: greeting, latest update, filter chips (All / Active / Resolved), report list. */
public class ReporterHomeActivity extends AppCompatActivity {

    private User user;
    private List<Report> allReports = new ArrayList<>();
    private ReportAdapter adapter;
    private ChipGroup chipGroup;
    private Chip chipAll;
    private Chip chipActive;
    private Chip chipResolved;
    private TextView tvLatestUpdate;
    private TextView tvEmpty;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        user = AuthHelper.get().getCurrentUser();
        if (user == null) {
            NavHelper.openLogin(this);
            return;
        }
        setContentView(R.layout.activity_reporter_home);
        UiUtils.setupEdgeToEdge(this, findViewById(R.id.root));
        UiUtils.bindHeader(this, user);
        NavHelper.setupReporterNav(this, findViewById(R.id.bottom_nav), R.id.nav_home, true);

        TextView tvGreeting = findViewById(R.id.tv_greeting);
        tvGreeting.setText(UiUtils.accent(getString(R.string.home_greeting, user.getName()), user.getName()));
        tvLatestUpdate = findViewById(R.id.tv_latest_update);
        tvEmpty = findViewById(R.id.tv_empty);
        chipGroup = findViewById(R.id.chip_group);
        chipAll = findViewById(R.id.chip_all);
        chipActive = findViewById(R.id.chip_active);
        chipResolved = findViewById(R.id.chip_resolved);
        updateChipCounts();

        RecyclerView rv = findViewById(R.id.rv_reports);
        rv.setLayoutManager(new LinearLayoutManager(this));
        adapter = new ReportAdapter(ReportAdapter.MODE_HOME, this::openDetail);
        rv.setAdapter(adapter);

        chipGroup.setOnCheckedStateChangeListener((group, checkedIds) -> applyFilter());
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (user != null) loadReports(); // refresh, so technician changes show up
    }

    private void loadReports() {
        ReportHelper.get().getMyReports(new DataCallback<List<Report>>() {
            @Override
            public void onSuccess(List<Report> result) {
                if (isFinishing()) return;
                allReports = result;
                updateChipCounts();
                updateLatestUpdate();
                applyFilter();
            }

            @Override
            public void onError(int messageRes) {
                if (isFinishing()) return;
                Toast.makeText(ReporterHomeActivity.this, messageRes, Toast.LENGTH_SHORT).show();
            }
        });
    }

    private void updateChipCounts() {
        chipAll.setText(getString(R.string.filter_all, allReports.size()));
        chipActive.setText(getString(R.string.filter_active, ReportHelper.countByStatus(allReports,
                Constants.STATUS_SUBMITTED, Constants.STATUS_IN_PROGRESS)));
        chipResolved.setText(getString(R.string.filter_resolved,
                ReportHelper.countByStatus(allReports, Constants.STATUS_COMPLETED)));
    }

    /** Shows the newest report that a technician has already worked on. */
    private void updateLatestUpdate() {
        for (Report r : allReports) { // already newest first
            if (!Constants.STATUS_SUBMITTED.equals(r.getStatus())) {
                tvLatestUpdate.setText(getString(R.string.home_update_text,
                        UiUtils.reportLabel(this, r.getId()), UiUtils.statusLabel(this, r.getStatus())));
                return;
            }
        }
        tvLatestUpdate.setText(R.string.home_no_update);
    }

    private void applyFilter() {
        int checked = chipGroup.getCheckedChipId();
        List<Report> shown;
        if (checked == R.id.chip_active) {
            shown = ReportHelper.filterByStatus(allReports, Constants.STATUS_SUBMITTED, Constants.STATUS_IN_PROGRESS);
        } else if (checked == R.id.chip_resolved) {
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
