"use client";

import { useEffect, useState } from "react";
import { shrink } from "@/lib/media";
import { useStore } from "@/lib/store";
import { supabase } from "@/lib/supabase";

export function Profile() {
  const { members, cloud, set, refreshMembers } = useStore();
  const me = members.find((m) => m.id === "me");
  const [name, setName] = useState(me?.name ?? "");
  const [bio, setBio] = useState(me?.bio ?? "");
  const [photo, setPhoto] = useState(me?.photo ?? "");
  const [msg, setMsg] = useState("");
  useEffect(() => { setName(me?.name ?? ""); setBio(me?.bio ?? ""); setPhoto(me?.photo ?? ""); }, [cloud?.uid]); // eslint-disable-line react-hooks/exhaustive-deps

  async function pick(file?: File) {
    if (!file) return;
    try { setPhoto(await shrink(new Blob([file], { type: "image/jpeg" }), 220)); setMsg("اضغط «احفظ ملفي»."); }
    catch { setMsg("تعذّرت قراءة الصورة."); }
  }
  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (cloud) {
      const { error } = await supabase.rpc("save_profile", { ws: cloud.ws, person: name, about: bio, picture: photo });
      if (error) return setMsg("تعذّر الحفظ. جرّب مرة ثانية.");
      await refreshMembers();
    } else set((s) => ({ ...s, members: s.members.map((m) => (m.id === "me" ? { ...m, name: name.trim() || m.name, bio, photo } : m)) }));
    setMsg("حُفظ ملفك، ويظهر في المكتب.");
  }

  return (
    <form className="glass pad stack" onSubmit={save}>
      <div className="row">
        <label className="avatar" title="غيّر الصورة">
          {photo ? <img src={photo} alt="صورتك" /> : <span>صورة</span>}
          <input type="file" hidden accept="image/png,image/jpeg,image/webp" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
        </label>
        <div><h2>ملفي</h2><p className="muted">{me?.role}{me?.unit ? `، ${me.unit}` : ""}. المسمى والقسم يحددهما المدير.</p></div>
        {photo && <button type="button" className="btn small" onClick={() => setPhoto("")}>أزل الصورة</button>}
      </div>
      <label className="field">الاسم<input required maxLength={40} value={name} onChange={(e) => setName(e.target.value)} /></label>
      <label className="field">نبذة عنك<textarea rows={3} maxLength={300} value={bio} onChange={(e) => setBio(e.target.value)} /></label>
      <div className="row"><button className="btn primary">احفظ ملفي</button><span role="status">{msg}</span></div>
    </form>
  );
}
