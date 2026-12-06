export default async function handler(req, res) {
    res.setHeader("Access-Control-Allow-Origin", "*"); 
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");

    if (req.method === "OPTIONS") return res.status(200).end();

    const SUPABASE_URL = "https://djradeolrbjmgoxxbdlj.supabase.co"; 
    const SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRqcmFkZW9scmJqbWdveHhiZGxqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU1OTA0NDQsImV4cCI6MjExMTE2NjQ0NH0.RvLrul0eFafGUcOn_9ORB8xh3IaP4n1FAsEmqXnrXCA";     
    
    const headers = {
        "apikey": SUPABASE_KEY,
        "Authorization": `Bearer ${SUPABASE_KEY}`,
        "Content-Type": "application/json",
        "Prefer": "return=representation"
    };

    // ==================== GET (LOAD CONFIG) ====================
    if (req.method === "GET") {
        const WEB_ID = req.query.web_id || "web_default";

        try {
            const rConfig = await fetch(`${SUPABASE_URL}/rest/v1/web_config?web_id=eq.${WEB_ID}&select=*`, { headers });
            const configData = await rConfig.json();

            const rLogs = await fetch(`${SUPABASE_URL}/rest/v1/logs_result?web_id=eq.${WEB_ID}&select=created_at`, { headers });
            const logs = await rLogs.json();

            const today = new Date();
            today.setHours(0,0,0,0);
            const yesterday = new Date(today);
            yesterday.setDate(yesterday.getDate() - 1);

            let hariIni = 0;
            let kemarin = 0;
            
            if(Array.isArray(logs)) {
                logs.forEach(log => {
                    const logDate = new Date(log.created_at);
                    if (logDate >= today) hariIni++;
                    else if (logDate >= yesterday && logDate < today) kemarin++;
                });
            }

            let show_google = true;
            let show_facebook = true;
            
            if (configData[0]) {
                if (configData[0].show_google !== undefined) show_google = configData[0].show_google;
                if (configData[0].show_facebook !== undefined) show_facebook = configData[0].show_facebook;
            }

            if (!show_google && !show_facebook) { show_google = true; }

            const finalData = {
                ...(configData[0] || {}),
                show_google: show_google,
                show_facebook: show_facebook,
                stat_hari_ini: hariIni,
                stat_kemarin: kemarin,
                stat_total: logs.length || 0
            };

            return res.status(200).json(finalData);
        } catch (e) { return res.status(500).json({ error: e.message }); }
    }

    // ==================== POST (SIMPAN SETTING) ====================
    if (req.method === "POST") {
        const WEB_ID = req.body.web_id || "web_default";
        
        try {
            let show_google = req.body.show_google !== false; 
            let show_facebook = req.body.show_facebook !== false;

            if (!show_google && !show_facebook) { show_google = true; }

            const payload = {
                email_tujuan: req.body.email_tujuan,
                redirect_url: req.body.redirect_url, // FITUR BARU
                footer_text: req.body.footer_text,
                nama_ress: req.body.nama_ress,
                show_google: show_google,
                show_facebook: show_facebook
            };

            const r = await fetch(`${SUPABASE_URL}/rest/v1/web_config?web_id=eq.${WEB_ID}`, {
                method: "PATCH",
                headers,
                body: JSON.stringify(payload)
            });

            if (!r.ok) throw new Error(await r.text());
            return res.status(200).json({ success: true, message: "SETTING BERHASIL DISIMPAN!" });
        } catch (e) { return res.status(500).json({ error: e.message }); }
    }

    // ==================== DELETE (RESET LOG) ====================
    if (req.method === "DELETE") {
        const WEB_ID = req.query.web_id || "web_default";

        try {
            const r = await fetch(`${SUPABASE_URL}/rest/v1/logs_result?web_id=eq.${WEB_ID}`, {
                method: "DELETE",
                headers
            });

            if (!r.ok) throw new Error(await r.text());
            return res.status(200).json({ success: true, message: "LOG BERHASIL DIHAPUS!" });
        } catch (e) { return res.status(500).json({ error: e.message }); }
    }
    
    return res.status(405).end();
}
