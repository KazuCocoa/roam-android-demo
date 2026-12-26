package demo.roam.bench;

import android.content.Context;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.TextView;
import androidx.recyclerview.widget.GridLayoutManager;
import androidx.recyclerview.widget.RecyclerView;

/** Six columns and twelve rows. A shared resource ID is deliberately not a seat identity. */
final class SeatGrid extends RecyclerView.Adapter<SeatGrid.Holder> {
    private static final int COLUMNS = 6;
    private static final int ROWS = 12;
    private final boolean reverse;
    private final TextView status;

    SeatGrid(boolean reverse, TextView status) {
        this.reverse = reverse;
        this.status = status;
    }

    static RecyclerView create(Context context, boolean reverse, TextView status) {
        RecyclerView grid = new RecyclerView(context);
        grid.setId(R.id.seats);
        grid.setLayoutManager(new GridLayoutManager(context, COLUMNS));
        grid.setItemAnimator(null);
        grid.setAdapter(new SeatGrid(reverse, status));
        return grid;
    }

    static final class Holder extends RecyclerView.ViewHolder {
        final Button seat;
        Holder(Button seat) {
            super(seat);
            this.seat = seat;
        }
    }

    @Override public Holder onCreateViewHolder(ViewGroup parent, int type) {
        Button b = new Button(parent.getContext());
        b.setId(R.id.seat);
        b.setAllCaps(false);
        b.setTextSize(14);
        b.setMinHeight(0);
        b.setMinWidth(0);
        b.setPadding(0, 0, 0, 0);
        b.setStateListAnimator(null);
        b.setTextColor(Color.WHITE);
        GradientDrawable tile = new GradientDrawable();
        tile.setColor(0xff08675c);
        tile.setCornerRadius(18);
        b.setBackground(tile);
        int margin = Math.round(2 * parent.getResources().getDisplayMetrics().density);
        int height = Math.max(1, parent.getMeasuredHeight() / ROWS - 2 * margin);
        RecyclerView.LayoutParams params = new RecyclerView.LayoutParams(-1, height);
        params.setMargins(margin, margin, margin, margin);
        b.setLayoutParams(params);
        return new Holder(b);
    }

    @Override public void onBindViewHolder(Holder holder, int position) {
        int index = reverse ? getItemCount() - 1 - position : position;
        String code = Integer.toString(1 + index / COLUMNS) + (char) ('A' + index % COLUMNS);
        String label = "Seat " + code;
        holder.seat.setText(code);
        holder.seat.setContentDescription(label);
        holder.seat.setOnClickListener(v -> status.setText(label + " selected"));
    }

    @Override public int getItemCount() {
        return ROWS * COLUMNS;
    }
}
