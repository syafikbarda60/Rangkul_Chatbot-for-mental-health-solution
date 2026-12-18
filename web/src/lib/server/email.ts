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
      text: `Kode reset kata sandimu: ${code}\n\nKode ini berlaku selama 10 menit dan hanya bisa dipakai sekali.`,
    }),
  });
  if (!res.ok) throw new Error("Email reset kata sandi gagal dikirim.");
}
