package com.mobappdev.spotfix.adapters;

import android.content.Context;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.ImageView;
import android.widget.TextView;

import androidx.annotation.NonNull;
import androidx.core.content.ContextCompat;
import androidx.recyclerview.widget.RecyclerView;

import com.google.android.material.card.MaterialCardView;
import com.mobappdev.spotfix.R;
import com.mobappdev.spotfix.data.PhotoHelper;
import com.mobappdev.spotfix.models.Report;
import com.mobappdev.spotfix.utils.Constants;
import com.mobappdev.spotfix.utils.UiUtils;

import java.util.ArrayList;
import java.util.List;

/**
 * Shows a list of reports. One adapter, three looks:
 * - MODE_HOME:       big card (Reporter Home)
 * - MODE_HISTORY:    card with thumbnail + urgency tag (My Reports)
 * - MODE_TECHNICIAN: like History, plus reporter name, and "submitted" reports are highlighted
 */
public class ReportAdapter extends RecyclerView.Adapter<ReportAdapter.ViewHolder> {

    public static final int MODE_HOME = 0;
    public static final int MODE_HISTORY = 1;
    public static final int MODE_TECHNICIAN = 2;

    public interface OnReportClickListener {
        void onReportClick(Report report);
    }

    private final List<Report> items = new ArrayList<>();
    private final int mode;
    private final OnReportClickListener listener;

    public ReportAdapter(int mode, OnReportClickListener listener) {
        this.mode = mode;
        this.listener = listener;
    }

    /** Replaces the whole list. */
    public void submitList(List<Report> reports) {
        items.clear();
        items.addAll(reports);
        notifyDataSetChanged();
    }

    @NonNull
    @Override
    public ViewHolder onCreateViewHolder(@NonNull ViewGroup parent, int viewType) {
        int layout = mode == MODE_HOME ? R.layout.item_report_home : R.layout.item_report_list;
        View view = LayoutInflater.from(parent.getContext()).inflate(layout, parent, false);
        return new ViewHolder(view);
    }

    @Override
    public void onBindViewHolder(@NonNull ViewHolder holder, int position) {
        Report report = items.get(position);
        Context context = holder.itemView.getContext();

        holder.tvId.setText(UiUtils.reportLabel(context, report.getId()));
        holder.tvTime.setText(UiUtils.timeAgo(report.getCreatedAt()));
        UiUtils.bindStatus(holder.tvStatus, report.getStatus());

        if (mode == MODE_HOME) {
            holder.tvTitle.setText(report.getCategory());
            holder.tvLocation.setText(report.getLocation());
        } else {
            holder.tvTitle.setText(context.getString(R.string.card_title_format,
                    report.getCategory(), report.getLocation()));
            UiUtils.bindPriority(holder.tvPriority, report.getUrgency());
            PhotoHelper.loadInto(holder.ivThumb, report.getPhotoUrl());
        }

        if (mode == MODE_TECHNICIAN) {
            holder.tvReporter.setVisibility(View.VISIBLE);
            holder.tvReporter.setText(context.getString(R.string.reported_by, report.getReporterName()));
            // Highlight reports nobody has started yet, so they are not missed
            boolean isNew = Constants.STATUS_SUBMITTED.equals(report.getStatus());
            holder.card.setStrokeWidth(isNew
                    ? context.getResources().getDimensionPixelSize(R.dimen.stroke_highlight) : 0);
            holder.card.setStrokeColor(ContextCompat.getColor(context, R.color.ocean_cobalt));
            holder.card.setCardBackgroundColor(ContextCompat.getColor(context,
                    isNew ? R.color.ice_mist : R.color.surface_white));
        }

        holder.itemView.setOnClickListener(v -> listener.onReportClick(report));
    }

    @Override
    public int getItemCount() {
        return items.size();
    }

    static class ViewHolder extends RecyclerView.ViewHolder {
        final MaterialCardView card;
        final TextView tvId;
        final TextView tvTime;
        final TextView tvTitle;
        final TextView tvStatus;
        // Only in some layouts (may be null)
        final TextView tvLocation;
        final TextView tvPriority;
        final TextView tvReporter;
        final ImageView ivThumb;

        ViewHolder(@NonNull View itemView) {
            super(itemView);
            card = itemView.findViewById(R.id.card_item);
            tvId = itemView.findViewById(R.id.tv_item_id);
            tvTime = itemView.findViewById(R.id.tv_item_time);
            tvTitle = itemView.findViewById(R.id.tv_item_title);
            tvStatus = itemView.findViewById(R.id.tv_item_status);
            tvLocation = itemView.findViewById(R.id.tv_item_location);
            tvPriority = itemView.findViewById(R.id.tv_item_priority);
            tvReporter = itemView.findViewById(R.id.tv_item_reporter);
            ivThumb = itemView.findViewById(R.id.iv_item_thumb);
        }
    }
}
