package demo.roam.bench;

import android.app.Activity;
import android.content.Intent;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.Switch;
import android.widget.TextView;
import androidx.recyclerview.widget.RecyclerView;

public final class TriageActivity extends Activity {
    private final Handler clock = new Handler(Looper.getMainLooper());
    private LinearLayout screen;
    private TextView status;

    @Override public void onCreate(Bundle bundle) {
        super.onCreate(bundle);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        show(getIntent());
    }
    @Override public void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        show(intent);
    }
    @Override public void onDestroy() {
        clock.removeCallbacksAndMessages(null);
        super.onDestroy();
    }
    private Button button(String label, Runnable run) {
        Button b = new Button(this);
        b.setAllCaps(false);
        b.setText(label);
        b.setContentDescription(label);
        b.setOnClickListener(v -> run.run());
        screen.addView(b);
        return b;
    }
    private void seat() {
        button("Seat 5A", () -> status.setText("Seat 5A selected"));
    }

    private RecyclerView addSeats(boolean reverse) {
        RecyclerView grid = SeatGrid.create(this, reverse, status);
        screen.addView(grid, new LinearLayout.LayoutParams(-1, 0, 1));
        return grid;
    }

    private void quote(int ms) {
        TextView fare = new TextView(this);
        fare.setId(android.R.id.text1);
        fare.setTextSize(20);
        fare.setText("—");
        screen.addView(fare);
        button("Calculate fare", () -> {
            fare.setText("Calculating…");
            clock.postDelayed(() -> fare.setText("¥4,200"), ms);
        });
        button("Continue", () -> {
            if ("¥4,200".contentEquals(fare.getText())) status.setText("Fare accepted");
        });
    }

    private void flash(String message, String restored, int ms) {
        clock.postDelayed(() -> status.setText(message), ms);
        clock.postDelayed(() -> status.setText(restored), ms + 800);
    }

    private void show(Intent intent) {
        clock.removeCallbacksAndMessages(null);
        String id = intent.getStringExtra("scenario");
        int ms = Math.max(0, Math.min(5000, intent.getIntExtra("delayMs", 0)));
        screen = new LinearLayout(this);
        screen.setOrientation(LinearLayout.VERTICAL);
        screen.setPadding(32,120,32,0);
        status = new TextView(this);
        status.setId(android.R.id.message);
        status.setTextSize(21);
        status.setMinHeight(100);
        status.setText("Ready");
        screen.addView(status);
        switch (id == null ? "R" : id) {
            case "saved":
            case "resaved":
                status.setText("Saved");
                button("Save trip", () -> {
                    if ("resaved".equals(id)) {
                        status.setText("Saving");
                        clock.postDelayed(() -> status.setText("Saved"), ms);
                    }
                });
                break;
            case "switch":
                Switch alerts = new Switch(this);
                alerts.setText("Alerts");
                alerts.setContentDescription("Alerts");
                alerts.setClickable(false);
                screen.addView(alerts);
                button("Enable alerts", () -> clock.postDelayed(() -> alerts.setChecked(true), ms));
                break;
            case "loading":
                status.setText("Loading");
                button("Finish loading", () -> clock.postDelayed(() -> status.setText("Ready"), ms));
                break;
            case "error":
            case "quiet":
                button("Check fare", () -> {
                    if ("error".equals(id)) flash("Network error", "Ready", ms);
                });
                break;
            case "revert":
                status.setText("Seat available");
                button("Hold seat", () -> flash("Seat held", "Seat available", ms));
                break;
            case "A":
                button("Refresh seats", () -> {
                    screen.removeViewAt(2);
                    seat();
                });
                seat();
                break;
            case "B": {
                Button reserve = button("Reserve", () -> status.setText("Trip booked!"));
                reserve.setEnabled(false);
                button("Check availability", () -> {
                    status.setText("Checking availability…");
                    clock.postDelayed(() -> {
                        reserve.setEnabled(true);
                        status.setText("Seats available");
                    },ms);
                });
                break;
            }
            case "C":
            case "H":
                button("Issue once", () -> {
                    screen.getChildAt(1).setEnabled(false);
                    status.setText("Processing…");
                    clock.postDelayed(() -> status.setText("H".equals(id) ? "2 tickets issued" : "1 ticket issued"),ms);
                });
                break;
            case "F":
                button("Sort by price", () -> clock.postDelayed(() -> {
                    android.view.View local = screen.getChildAt(3);
                    screen.removeViewAt(3);
                    screen.addView(local,2);
                },ms));
                button("08:30 Express", () -> status.setText("Review express"));
                button("10:30 Local", () -> status.setText("Review local"));
                break;
            case "G":
                quote(ms);
                break;
            case "T":
                quote(ms);
                addSeats(false);
                break;
            case "S":
                button("Reverse order", () -> clock.postDelayed(() -> {
                    RecyclerView grid = screen.findViewById(R.id.seats);
                    grid.setAdapter(new SeatGrid(true, status));
                }, ms));
                addSeats(false);
                break;
            case "R":
                button("Refresh seats", () -> {
                    // Replace the subtree so old WebDriver handles must detach.
                    screen.removeView(screen.findViewById(R.id.seats));
                    addSeats(false);
                });
                addSeats(false);
                break;
        }
        setContentView(screen);
    }
}
