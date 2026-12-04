package com.smailmelki.melkicad;

import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@CapacitorPlugin(name = "AppUpdater")
public class AppUpdaterPlugin extends Plugin {
    private final ExecutorService executor = Executors.newSingleThreadExecutor();
    private File updateDirectory() { return new File(getContext().getFilesDir(), "updates"); }

    @PluginMethod
    public void canInstall(PluginCall call) {
        boolean allowed = Build.VERSION.SDK_INT < 26 || getContext().getPackageManager().canRequestPackageInstalls();
        JSObject result = new JSObject(); result.put("allowed", allowed); call.resolve(result);
    }

    @PluginMethod
    public void requestPermission(PluginCall call) {
        try {
            if (Build.VERSION.SDK_INT >= 26) {
                Uri packageUri = Uri.parse("package:" + getContext().getPackageName());
                Intent intent = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, packageUri);
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getActivity().startActivity(intent);
            }
            JSObject result = new JSObject(); result.put("opened", true); call.resolve(result);
        } catch (Exception error) { call.reject("تعذّر فتح إعدادات إذن التثبيت", error); }
    }

    @PluginMethod
    public void download(PluginCall call) {
        String address = call.getString("url");
        String fileName = call.getString("fileName", "MelkiCAD-update.apk");
        Long expectedSize = call.getLong("expectedSize");
        String expectedHash = call.getString("expectedSha256", "");
        if (address == null || !address.toLowerCase(Locale.ROOT).startsWith("https://")) {
            call.reject("رابط تنزيل التحديث غير آمن"); return;
        }
        fileName = new File(fileName.replace('\\', '/')).getName().replaceAll("[^A-Za-z0-9._-]", "_");
        if (!fileName.toLowerCase(Locale.ROOT).endsWith(".apk")) fileName += ".apk";
        final String safeName = fileName;
        final Long size = expectedSize;
        final String hash = expectedHash == null ? "" : expectedHash.trim();
        executor.execute(() -> {
            File temp = null;
            HttpURLConnection connection = null;
            try {
                if (!updateDirectory().exists() && !updateDirectory().mkdirs()) throw new IllegalStateException("تعذّر إنشاء مجلد التحديث");
                File target = new File(updateDirectory(), safeName);
                temp = new File(updateDirectory(), safeName + ".part");
                connection = (HttpURLConnection) new URL(address).openConnection();
                connection.setConnectTimeout(20000); connection.setReadTimeout(60000);
                connection.setInstanceFollowRedirects(true);
                connection.setRequestProperty("User-Agent", "MelkiCAD-Android-Updater");
                connection.connect();
                int code = connection.getResponseCode();
                if (code < 200 || code >= 300) throw new IllegalStateException("فشل تنزيل APK (HTTP " + code + ")");
                long total = connection.getContentLengthLong();
                if (total <= 0 && size != null) total = size;
                MessageDigest digest = MessageDigest.getInstance("SHA-256");
                long loaded = 0;
                try (InputStream input = connection.getInputStream(); FileOutputStream output = new FileOutputStream(temp, false)) {
                    byte[] buffer = new byte[65536]; int count;
                    while ((count = input.read(buffer)) != -1) {
                        output.write(buffer, 0, count); digest.update(buffer, 0, count); loaded += count;
                        JSObject progress = new JSObject(); progress.put("loaded", loaded); progress.put("total", total);
                        notifyListeners("downloadProgress", progress);
                    }
                    output.flush(); output.getFD().sync();
                }
                if (loaded <= 0 || (size != null && size > 0 && loaded != size)) throw new IllegalStateException("حجم APK بعد التنزيل لا يطابق الحجم المنشور");
                StringBuilder hex = new StringBuilder();
                for (byte value : digest.digest()) hex.append(String.format(Locale.ROOT, "%02x", value & 0xff));
                String actualHash = hex.toString();
                if (!hash.isEmpty() && !actualHash.equalsIgnoreCase(hash)) throw new IllegalStateException("فشل التحقق من SHA-256؛ ملف التحديث غير مطابق");
                byte[] header = new byte[4];
                try (InputStream input = new java.io.FileInputStream(temp)) {
                    if (input.read(header) != 4 || header[0] != 'P' || header[1] != 'K') throw new IllegalStateException("الملف الذي تم تنزيله ليس حزمة APK/ZIP صالحة");
                }
                if (target.exists() && !target.delete()) throw new IllegalStateException("تعذّر استبدال ملف التحديث السابق");
                if (!temp.renameTo(target)) throw new IllegalStateException("تعذّر حفظ ملف APK النهائي");
                JSObject result = new JSObject(); result.put("path", target.getAbsolutePath()); result.put("bytes", loaded); result.put("sha256", actualHash);
                call.resolve(result);
            } catch (Exception error) {
                if (temp != null && temp.exists()) temp.delete();
                call.reject(error.getMessage() == null ? "فشل تنزيل التحديث" : error.getMessage(), error);
            } finally { if (connection != null) connection.disconnect(); }
        });
    }

    @PluginMethod
    public void install(PluginCall call) {
        String path = call.getString("path");
        try {
            if (path == null) throw new IllegalArgumentException("مسار APK غير موجود");
            File base = updateDirectory().getCanonicalFile();
            File apk = new File(path).getCanonicalFile();
            if (!apk.getPath().startsWith(base.getPath() + File.separator) || !apk.isFile() || apk.length() == 0)
                throw new IllegalArgumentException("ملف APK غير موجود أو مساره غير صالح");
            if (Build.VERSION.SDK_INT >= 26 && !getContext().getPackageManager().canRequestPackageInstalls()) {
                JSObject result = new JSObject(); result.put("status", "permission_required"); call.resolve(result); return;
            }
            Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", apk);
            Intent intent = new Intent(Intent.ACTION_VIEW);
            intent.setDataAndType(uri, "application/vnd.android.package-archive");
            intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            JSObject result = new JSObject(); result.put("status", "launched"); call.resolve(result);
        } catch (Exception error) { call.reject("تعذّر فتح مُثبّت Android: " + error.getMessage(), error); }
    }
}