package com.slatedraft.tablet;

import android.app.Activity;
import android.graphics.Color;
import android.hardware.display.DisplayManager;
import android.os.Build;
import android.view.Display;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.WebView;
import android.widget.FrameLayout;
import java.util.Locale;

/** Keeps one live editor through rotations, multi-window resizing and display changes. */
final class LandscapeWorkspace extends FrameLayout implements DisplayManager.DisplayListener {
    private final WebView editor;
    private final Window window;
    private final DisplayManager displays;
    private boolean active, rotated;
    private int keyboardBottom;
    volatile String displayInfo="";

    LandscapeWorkspace(Activity activity, WebView editor) {
        super(activity);
        this.editor=editor;
        window=activity.getWindow();
        displays=activity.getSystemService(DisplayManager.class);
        setBackgroundColor(Color.rgb(16,27,38));
        addView(editor,new LayoutParams(LayoutParams.MATCH_PARENT,LayoutParams.MATCH_PARENT));
        if(Build.VERSION.SDK_INT>=30) {
            window.setDecorFitsSystemWindows(false);
            setOnApplyWindowInsetsListener((v,i)->{
                android.graphics.Insets safe=i.getInsets(WindowInsets.Type.systemBars()|
                    WindowInsets.Type.displayCutout()|WindowInsets.Type.mandatorySystemGestures());
                int ime=i.getInsets(WindowInsets.Type.ime()).bottom;
                if(ime!=keyboardBottom) {keyboardBottom=ime;requestLayout();}
                setPadding(safe.left,safe.top,safe.right,safe.bottom);
                return WindowInsets.CONSUMED;
            });
        }
    }

    // sensorLandscape handles normal phones and tablets. In a portrait window
    // imposed by Android, rotate the entire WebView including pointer mapping.
    // Determine orientation before subtracting the transient keyboard inset.
    @Override protected void onMeasure(int widthSpec,int heightSpec) {
        int width=MeasureSpec.getSize(widthSpec),height=MeasureSpec.getSize(heightSpec);
        setMeasuredDimension(width,height);
        int w=Math.max(1,width-getPaddingLeft()-getPaddingRight());
        int h=Math.max(1,height-getPaddingTop()-getPaddingBottom());
        rotated=h>w;
        h=Math.max(1,h-Math.max(0,keyboardBottom-getPaddingBottom()));
        editor.measure(MeasureSpec.makeMeasureSpec(rotated?h:w,MeasureSpec.EXACTLY),
                       MeasureSpec.makeMeasureSpec(rotated?w:h,MeasureSpec.EXACTLY));
    }

    @Override protected void onLayout(boolean changed,int left,int top,int right,int bottom) {
        int x=getPaddingLeft(),y=getPaddingTop();
        editor.setPivotX(0);
        editor.setPivotY(0);
        editor.setRotation(rotated?90f:0f);
        editor.setTranslationX(rotated?editor.getMeasuredHeight():0);
        editor.layout(x,y,x+editor.getMeasuredWidth(),y+editor.getMeasuredHeight());
    }

    void resume() {
        active=true;
        displays.registerDisplayListener(this,null);
        post(()->{
            if(!active)return;
            if(Build.VERSION.SDK_INT>=30) {
                WindowInsetsController controller=window.getInsetsController();
                if(controller!=null) {
                    controller.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                    controller.hide(WindowInsets.Type.systemBars());
                }
            } else {
                window.getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY|
                    View.SYSTEM_UI_FLAG_HIDE_NAVIGATION|View.SYSTEM_UI_FLAG_FULLSCREEN);
            }
            preferHighRefresh();
        });
    }
    void pause() {
        active=false;
        displays.unregisterDisplayListener(this);
    }
    @Override public void onDisplayAdded(int id){preferHighRefresh();}
    @Override public void onDisplayRemoved(int id){preferHighRefresh();}
    @Override public void onDisplayChanged(int id){preferHighRefresh();}
    @Override protected void onConfigurationChanged(android.content.res.Configuration configuration) {
        super.onConfigurationChanged(configuration);
        post(this::preferHighRefresh);
    }

    private void preferHighRefresh() {
        Display display=getDisplay();
        if(!active||display==null||!display.isValid())return;
        Display.Mode current=display.getMode(),fastest=current;
        int width=current.getPhysicalWidth(),height=current.getPhysicalHeight();
        // Do not switch resolution just to obtain a faster display mode.
        for(Display.Mode mode:display.getSupportedModes()) {
            if(mode.getPhysicalWidth()==width && mode.getPhysicalHeight()==height &&
               mode.getRefreshRate()>fastest.getRefreshRate())fastest=mode;
        }
        float hz=fastest.getRefreshRate();
        if(!(hz>0)||!Float.isFinite(hz))return;
        WindowManager.LayoutParams params=window.getAttributes();
        if(Build.VERSION.SDK_INT>=34) {
            if(params.preferredRefreshRate!=hz) {
                params.preferredRefreshRate=hz;
                window.setAttributes(params);
            }
        } else if(params.preferredDisplayModeId!=fastest.getModeId()) {
            params.preferredDisplayModeId=fastest.getModeId();
            window.setAttributes(params);
        }
        if(Build.VERSION.SDK_INT>=35 && editor.getRequestedFrameRate()!=hz)
            editor.setRequestedFrameRate(hz);
        displayInfo=String.format(Locale.US,"%d × %d pixels · %.1f Hz reported · %.1f Hz requested",
            Math.max(width,height),Math.min(width,height),display.getRefreshRate(),hz);
    }
}
