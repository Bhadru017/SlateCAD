package com.slatedraft.tablet;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ClipData;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.util.Base64;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.*;
import android.widget.FrameLayout;
import android.widget.Toast;
import java.io.*;
import java.util.*;
import java.util.concurrent.*;
import org.json.JSONObject;

/** The editor has no network permission. All web resources come from the APK. */
public final class MainActivity extends Activity {
    private static final int PICK=101, CREATE=102;
    private static final String DOMAIN="appassets.androidplatform.net";
    private static final String START="https://"+DOMAIN+"/tablet/index.html";
    private final ExecutorService io=Executors.newSingleThreadExecutor();
    private WebView view;
    private ValueCallback<Uri[]> chooser;
    private File pendingDir, saving;
    private boolean dirty, inPicker, warned, ready;
    private final Bridge bridge=new Bridge();

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        pendingDir=new File(getFilesDir(),"outbox");
        pendingDir.mkdirs();
        if(state!=null && state.getString("pending")!=null) {
            File folder=new File(pendingDir,state.getString("pending"));
            File[] files=folder.listFiles(f->f.isFile() && !f.getName().equals(".partial"));
            if(files!=null && files.length==1) { saving=files[0]; inPicker=true; }
        }
        FrameLayout frame=new FrameLayout(this);
        frame.setBackgroundColor(Color.rgb(16,27,38));
        if(Build.VERSION.SDK_INT>=35) {
            frame.setOnApplyWindowInsetsListener((v,i)->{
                android.graphics.Insets inset=i.getInsets(WindowInsets.Type.systemBars()|
                    WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
                v.setPadding(inset.left,inset.top,inset.right,inset.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        view=new WebView(this);
        if(Build.VERSION.SDK_INT>=33) view.setAutoHandwritingEnabled(false);
        frame.addView(view,new FrameLayout.LayoutParams(-1,-1));
        setContentView(frame);
        WebSettings settings=view.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(true);
        settings.setSupportMultipleWindows(false);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setSupportZoom(false);
        settings.setTextZoom(100);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        view.setBackgroundColor(Color.rgb(16,27,38));
        view.setOverScrollMode(View.OVER_SCROLL_NEVER);
        view.addJavascriptInterface(bridge,"SlateFiles");
        view.setWebViewClient(new LocalContent(getAssets()));
        view.setWebChromeClient(new WebChromeClient(){
            @Override public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> cb,FileChooserParams opts){
                if(inPicker) { cb.onReceiveValue(null); return true; }
                chooser=cb;
                Intent open=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                    .setType("*/*").putExtra(Intent.EXTRA_ALLOW_MULTIPLE,opts.getMode()==FileChooserParams.MODE_OPEN_MULTIPLE);
                try { inPicker=true; startActivityForResult(open,PICK); }
                catch(RuntimeException ex){ inPicker=false; chooser=null; cb.onReceiveValue(null); toast("No file picker is available."); }
                return true;
            }
        });
        view.loadUrl(START+"?webgl");
    }

    private static final class LocalContent extends WebViewClient {
        private final android.content.res.AssetManager assets;
        LocalContent(android.content.res.AssetManager assets){this.assets=assets;}
        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            String page=r.getUrl().buildUpon().clearQuery().fragment(null).build().toString();
            if(r.isForMainFrame()) return !START.equals(page);
            return !("https://"+DOMAIN+"/cadcraft-web-0.22.1/index.html").equals(page);
        }
        @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest request) {
            Uri uri=request.getUrl();
            String name=uri.getPath();
            if("https".equals(uri.getScheme()) && DOMAIN.equals(uri.getAuthority()) && "GET".equals(request.getMethod())
                    && name!=null && name.matches("/(tablet|cadcraft-web-0[.]22[.]1)/[a-zA-Z0-9_./-]+") && !name.contains("..")){
                try {
                    String type=name.endsWith(".html")?"text/html":name.endsWith(".js")?"text/javascript":
                        name.endsWith(".css")?"text/css":name.endsWith(".wasm")?"application/wasm":
                        name.endsWith(".dxf")||name.endsWith(".dwg")?"application/octet-stream":"text/plain";
                    InputStream in=assets.open(name.substring(1));
                    return new WebResourceResponse(type,type.startsWith("text/")?"UTF-8":null,200,"OK",
                        Collections.singletonMap("Cache-Control","no-store"),in);
                } catch(IOException ignored) {}
            }
            return new WebResourceResponse("text/plain","UTF-8",404,"Not Found",Collections.emptyMap(),new ByteArrayInputStream(new byte[0]));
        }
    }

    private void toast(String message){ Toast.makeText(this,message,Toast.LENGTH_LONG).show(); }
    private void js(String code){ if(!isFinishing() && !isDestroyed()) view.evaluateJavascript(code,null); }
    private void status(String text) {
        toast(text);
        js("window.slateStatus && window.slateStatus("+JSONObject.quote(text)+")");
        refreshPending();
    }
    private List<File> backlog() {
        List<File> result=new ArrayList<>();
        File[] folders=pendingDir.listFiles();
        if(folders!=null) for(File f:folders) {
            File[] complete=f.listFiles(p->p.isFile() && !p.getName().equals(".partial"));
            if(complete!=null) Collections.addAll(result,complete);
        }
        result.sort((a,b)->Long.compare(b.lastModified(),a.lastModified()));
        return result;
    }
    private void refreshPending(){
        js("window.slatePending && window.slatePending("+backlog().size()+")");
    }
    private void showPending(){
        if(inPicker) return;
        List<File> files=backlog();
        if(files.isEmpty()){ toast("All files have been saved."); return; }
        String[] labels=new String[files.size()];
        for(int i=0;i<labels.length;i++){
            File f=files.get(i);
            labels[i]=f.getName()+"  ·  "+android.text.format.Formatter.formatShortFileSize(this,f.length())
                +"\n"+java.text.DateFormat.getDateTimeInstance().format(new Date(f.lastModified()));
        }
        new AlertDialog.Builder(this).setTitle("Finish saving a copy").setItems(labels,(d,i)->chooseDestination(files.get(i)))
            .setNegativeButton("Close",null).show();
    }
    private void chooseDestination(File f){
        if(inPicker || isFinishing() || isDestroyed()){ refreshPending(); return; }
        String name=f.getName(), lower=name.toLowerCase(Locale.ROOT);
        String type=lower.endsWith(".pdf")?"application/pdf":lower.endsWith(".png")?"image/png":
            lower.endsWith(".svg")?"image/svg+xml":lower.endsWith(".dwg")?"image/vnd.dwg":
            lower.endsWith(".dxf")?"application/dxf":"application/octet-stream";
        Intent intent=new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
            .setType(type).putExtra(Intent.EXTRA_TITLE,name);
        try { saving=f; inPicker=true; startActivityForResult(intent,CREATE); }
        catch(RuntimeException e){ saving=null; inPicker=false; status("Choose Pending to save the copy again."); }
    }

    /** A finished file stays private until Android reports a successful write. */
    public final class Bridge {
        private File staging;
        private FileOutputStream stream;
        private String title;
        private long remaining;
        @JavascriptInterface public void editorReady(){ runOnUiThread(()->{ready=true;refreshPending();}); }
        @JavascriptInterface public void changed(boolean value){ runOnUiThread(()->dirty=value); }
        @JavascriptInterface public void pending(){ runOnUiThread(MainActivity.this::showPending); }
        @JavascriptInterface public void warn(){ runOnUiThread(()->warned=true); }
        @JavascriptInterface public synchronized boolean begin(String name,long bytes){
            if(stream!=null || bytes<1 || bytes>512L*1024*1024) return false;
            try {
                title=name.replaceAll("[\\\\/:*?\"<>|\\p{Cntrl}]","_").trim();
                if(title.isEmpty() || title.startsWith(".")) title="Drawing"+title;
                if(title.length()>68) title=title.substring(title.length()-68);
                File folder=new File(pendingDir,UUID.randomUUID().toString());
                if(!folder.mkdir()) return false;
                staging=new File(folder,".partial");
                stream=new FileOutputStream(staging);
                remaining=bytes;
                return true;
            } catch(Exception ex){ abort();return false; }
        }
        @JavascriptInterface public synchronized boolean append(String text){
            if(stream==null || text.length()>524288) return false;
            try {
                byte[] bytes=Base64.decode(text,Base64.NO_WRAP);
                if(bytes.length>remaining) {abort();return false;}
                stream.write(bytes);remaining-=bytes.length;
                return true;
            } catch(Exception ex){abort();return false;}
        }
        @JavascriptInterface public synchronized boolean finishCopy(){
            if(stream==null || remaining!=0) {abort();return false;}
            try {
                stream.getFD().sync();
                stream.close();stream=null;
                File file=new File(staging.getParentFile(),title);
                if(!staging.renameTo(file)) {abort();return false;}
                staging=null;
                runOnUiThread(()->{refreshPending();chooseDestination(file);});
                return true;
            } catch(IOException ex){abort();return false;}
        }
        @JavascriptInterface public synchronized void abort(){
            if(stream!=null) try{stream.close();}catch(IOException ignored){}
            stream=null;
            if(staging!=null){staging.delete();staging.getParentFile().delete();staging=null;}
        }
    }

    @Override protected void onActivityResult(int request,int result,Intent data){
        super.onActivityResult(request,result,data);
        if(request!=PICK && request!=CREATE) return;
        inPicker=false;
        if(request==PICK){
            List<Uri> files=new ArrayList<>();
            if(result==RESULT_OK && data!=null){
                ClipData clip=data.getClipData();
                if(clip!=null) {
                    for(int i=0;i<clip.getItemCount() && i<64;i++){
                        Uri u=clip.getItemAt(i).getUri();
                        if(u!=null && "content".equals(u.getScheme())) files.add(u);
                    }
                } else if(data.getData()!=null && "content".equals(data.getData().getScheme())) files.add(data.getData());
            }
            ValueCallback<Uri[]> cb=chooser;chooser=null;
            if(cb!=null) cb.onReceiveValue(files.isEmpty()?null:files.toArray(new Uri[0]));
            return;
        }
        File file=saving;saving=null;
        if(file==null) {status("Check Pending to finish saving.");return;}
        Uri dest=data==null?null:data.getData();
        if(result!=RESULT_OK || dest==null || !"content".equals(dest.getScheme())){
            status("Copy kept in Pending. Choose a folder when ready.");return;
        }
        inPicker=true;
        io.execute(()->{
            try{
                try(InputStream src=new FileInputStream(file); OutputStream out=getContentResolver().openOutputStream(dest,"wt")){
                    if(out==null) throw new IOException("No output stream");
                    byte[] block=new byte[65536];
                    int n;
                    while((n=src.read(block))!=-1) out.write(block,0,n);
                    out.flush();
                }
                file.delete();
                file.getParentFile().delete();
                runOnUiThread(()->{inPicker=false;status("Saved to the selected folder.");});
            } catch(Exception e){
                runOnUiThread(()->{inPicker=false;status("Could not write the file. Retry from Pending.");});
            }
        });
    }
    @Override protected void onSaveInstanceState(Bundle out){
        if(saving!=null) out.putString("pending",saving.getParentFile().getName());
        super.onSaveInstanceState(out);
    }
    @Override public void onBackPressed(){
        if(inPicker) return;
        if(!ready) {confirmExit();return;}
        view.evaluateJavascript("window.slateBack ? window.slateBack() : false",result->{
            if(!"true".equals(result)) confirmExit();
        });
    }
    private void confirmExit(){
        String message=dirty||warned?"Unsaved drawing changes will be lost.":"Close the drawing workspace?";
        if(!backlog().isEmpty()) message+="\nCopies in Pending will stay on this tablet.";
        new AlertDialog.Builder(this).setTitle("Exit SlateCAD?").setMessage(message)
            .setNegativeButton("Keep editing",null).setPositiveButton("Exit",(d,i)->finish()).show();
    }
    @Override protected void onPause(){view.onPause();super.onPause();}
    @Override protected void onResume(){super.onResume();view.onResume();}
    @Override protected void onDestroy(){
        if(chooser!=null) chooser.onReceiveValue(null);
        view.removeJavascriptInterface("SlateFiles");
        view.destroy();io.shutdown();
        super.onDestroy();
    }
}
