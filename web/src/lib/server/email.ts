export async function sendPasswordResetEmail(to: string, code: string) {
  const apiKey = (process.env.RESEND_API_KEY ?? "").trim();
  const from = (process.env.EMAIL_FROM ?? "").trim();
  if (!apiKey || !from) throw new Error("RESEND_API_KEY dan EMAIL_FROM belum dikonfigurasi.");

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${apiKey}`, "content-type": "application/json" },
    body: JSON.stringify({
      from,
      to: [to],
      subject: "Kode reset kata sandi Rangkul",
      text: `Kode reset kata sandimu: ${code}\n\nKode ini berlaku selama 10 menit dan hanya bisa dipakai sekali. Jika kamu tidak meminta reset, abaikan email ini.`,
      html: `
        <div style="margin:0;background:#151b2b;padding:40px 16px;font-family:Arial,Helvetica,sans-serif;color:#20283a">
          <div style="max-width:520px;margin:0 auto">
            <div style="padding:0 8px 18px;color:#ffffff;font-size:24px;font-weight:700;letter-spacing:-.02em">Rangkul</div>
            <div style="background:#fffdf7;border-radius:24px;padding:32px 28px;box-shadow:0 16px 40px rgba(0,0,0,.24)">
              <div style="display:inline-block;background:#dff7e9;color:#226044;border-radius:999px;padding:7px 12px;font-size:12px;font-weight:700">RESET KATA SANDI</div>
              <h1 style="margin:22px 0 10px;font-size:28px;line-height:1.15;color:#20283a">Kamu mau masuk lagi?</h1>
              <p style="margin:0;color:#667085;font-size:16px;line-height:1.6">Gunakan kode di bawah untuk membuat kata sandi baru di Rangkul.</p>
              <div style="margin:26px 0;padding:20px;text-align:center;background:#eef0ff;border-radius:16px;color:#4452ad;font-size:34px;font-weight:700;letter-spacing:10px">${code}</div>
              <p style="margin:0;color:#667085;font-size:14px;line-height:1.6">Kode ini berlaku selama <strong style="color:#20283a">10 menit</strong> dan hanya bisa dipakai sekali.</p>
              <p style="margin:22px 0 0;padding-top:18px;border-top:1px solid #e6e8ee;color:#8a93a6;font-size:13px;line-height:1.6">Kalau kamu tidak meminta reset kata sandi, abaikan email ini. Kata sandimu tetap aman.</p>
            </div>
            <p style="margin:18px 8px 0;color:#aeb5c3;font-size:12px;line-height:1.5">Email otomatis dari Rangkul. Jangan balas email ini.</p>
          </div>
        </div>
      `,
    }),
  });
  if (!res.ok) {
    const detail = (await res.text()).slice(0, 500);
    throw new Error(`Resend ${res.status}: ${detail || "email ditolak"}`);
  }
}
