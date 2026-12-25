package demo.roam.bench;

import android.app.Activity;
import android.os.Bundle;
import android.graphics.*;
import android.graphics.drawable.GradientDrawable;
import android.view.*;
import android.widget.*;
import android.webkit.*;

public class MainActivity extends Activity {
    private String route;
    private LinearLayout layout;
    private WebView web;
    private static final int TEAL = 0xff08675c, INK = 0xff0e3033, PAPER = 0xfffaf7ed;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        route = getIntent().getStringExtra("route");
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        getWindow().setStatusBarColor(INK);
        if ("web".equals(route) || "extended".equals(route) || "timing".equals(route)) openPage();
        else screen(0);
    }

    private int dp(int n) { return Math.round(n * getResources().getDisplayMetrics().density); }

    private void openPage() {
        WebView.setWebContentsDebuggingEnabled(true);
        web = new WebView(this);
        web.setBackgroundColor(PAPER);
        web.getSettings().setJavaScriptEnabled(true);
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest req) {
                if (req.isForMainFrame() && "hybrid".equals(route)
                        && "roam://booked".equals(req.getUrl().toString())) {
                    v.post(() -> screen(3));
                }
                return true;
            }
        });
        setContentView(web);
        if ("timing".equals(route)) {
            String scenario = getIntent().getStringExtra("scenario");
            int delay = getIntent().getIntExtra("delayMs", 1600);
            web.loadUrl("file:///android_asset/timing.html?scenario="
                    + android.net.Uri.encode(scenario == null ? "refresh" : scenario) + "&delay=" + delay);
            return;
        }
        String suffix = "hybrid".equals(route) ? "#hybrid" : "extended".equals(route) ? "?extended=1" : "";
        web.loadUrl("file:///android_asset/index.html" + suffix);
    }

    private void closePage() {
        if (web != null) { web.destroy(); web = null; }
    }
    @Override protected void onDestroy() { closePage(); super.onDestroy(); }

    private TextView label(String s, int size, int color) {
        TextView t = new TextView(this);
        t.setText(s);
        t.setTextColor(color);
        t.setTextSize(size);
        t.setTypeface(Typeface.DEFAULT_BOLD);
        t.setPadding(0,dp(8),0,dp(8));
        layout.addView(t);
        return t;
    }

    private void choice(String name, String detail, int next) {
        Button b = new Button(this);
        boolean primary = detail == null;
        b.setAllCaps(false);
        b.setContentDescription(name);
        b.setText(primary ? name : name + "\n" + detail);
        b.setTextColor(primary ? Color.WHITE : INK);
        b.setGravity(primary ? Gravity.CENTER : Gravity.START|Gravity.CENTER_VERTICAL);
        b.setTextSize(16);
        b.setPadding(dp(17),dp(14),dp(17),dp(14));
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(primary ? TEAL : Color.WHITE);
        bg.setCornerRadius(dp(primary ? 30 : 16));
        b.setBackground(bg);
        b.setStateListAnimator(null);
        b.setOnClickListener(v -> {
            if (next == 1 && "hybrid".equals(route)) openPage();
            else if (next >= 0) screen(next);
        });
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(-1,-2);
        p.topMargin = dp(13);
        layout.addView(b,p);
    }

    private void screen(int step) {
        ScrollView scroll = new ScrollView(this);
        scroll.setBackgroundColor(PAPER);
        layout = new LinearLayout(this);
        layout.setOrientation(LinearLayout.VERTICAL);
        layout.setPadding(dp(22),dp(18),dp(22),dp(22));
        scroll.addView(layout);
        label("▲ roam",25,TEAL);
        ProgressBar bar = new ProgressBar(this,null,android.R.attr.progressBarStyleHorizontal);
        bar.setMax(4);
        bar.setProgress(step+1);
        layout.addView(bar);
        label(new String[]{"Find a day trip","Choose a train","Review your trip","Trip booked!"}[step],29,INK);
        layout.addView(new View(this) {
            @Override protected void onDraw(Canvas c) {
                c.scale(getWidth()/360f,getHeight()/170f);
                Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
                c.clipRect(0,0,360,170);
                p.setShader(new LinearGradient(0,0,0,110,0xffff8054,0xffffe8ab, Shader.TileMode.CLAMP));
                c.drawRect(0,0,360,110,p);
                p.setShader(null);
                p.setColor(0xfffff6ca);
                c.drawCircle(258,47,26,p);
                poly(c,p,0xff41768a,0,110,142,33,162,33,315,110);
                poly(c,p,Color.WHITE,90,62,142,33,162,33,212,60,175,52,162,70,145,49,119,64,126,50);
                p.setColor(0xff40aaaa);
                c.drawRect(0,108,360,170,p);
                poly(c,p,INK,0,84,95,122,0,122);
                poly(c,p,INK,360,79,256,124,360,124);
                poly(c,p,INK,0,135,187,170,360,140,360,170,0,170);
            }
            void poly(Canvas c, Paint p, int color, int... pts) {
                Path path = new Path();
                path.moveTo(pts[0],pts[1]);
                for(int i=2;i<pts.length;i+=2) path.lineTo(pts[i],pts[i+1]);
                path.close(); p.setColor(color); c.drawPath(path,p);
            }
        },-1,dp(160));
        if (step == 0) {
            choice("Lake Kawaguchi","Fuji Five Lakes     ·     2 h",1);
            choice("Arashiyama","Kyoto     ·     3 h",-1);
            choice("Kamakura","Sagami Bay     ·     1 h",-1);
        } else if (step == 1) {
            choice("08:30 Express","Shinjuku → Kawaguchiko     ·     10:30",2);
            choice("10:30 Local","Shinjuku → Kawaguchiko     ·     13:05",-1);
            choice("12:30 Express","Shinjuku → Kawaguchiko     ·     14:30",-1);
        } else {
            label("Lake Kawaguchi",23,INK);
            label("Shinjuku → Kawaguchiko",17,INK);
            label("08:30 Express • 1 traveler",16,TEAL);
            label(step==2 ? "Demo booking / No payment" : "Demo ticket / RM 0842",15,INK);
            if (step == 2) choice("Confirm trip",null,3);
            else choice("Start over",null,0);
        }
        setContentView(scroll);
        closePage();
    }
}
