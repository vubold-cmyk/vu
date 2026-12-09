const allowedSpecialties = {
  imaging: 'Chẩn đoán hình ảnh: radiology, CT, MRI, X-quang, siêu âm, y học hạt nhân, mạch máu và thuật ngữ điện quang.',
  anatomy: 'Giải phẫu học: giải phẫu định khu, giải phẫu cắt lớp, giải phẫu thần kinh, mạch máu, cơ xương khớp và danh pháp giải phẫu.',
  both: 'Chẩn đoán hình ảnh và giải phẫu học: CT, MRI, X-quang, siêu âm, giải phẫu định khu, giải phẫu cắt lớp, thần kinh, mạch máu.',
  general: 'Y khoa tổng quát, dùng thuật ngữ y học tiếng Việt chuẩn.'
};

export async function onRequestPost({ request, env }) {
  const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' };
  try {
    if (!env.GEMINI_API_KEY) return json({ error: 'Máy chủ chưa cấu hình GEMINI_API_KEY.' }, 500, cors);
    const body = await request.json();
    const text = typeof body.text === 'string' ? body.text.trim() : '';
    if (!text) return json({ error: 'Không có nội dung cần dịch.' }, 400, cors);
    if (text.length > 6500) return json({ error: 'Đoạn văn quá dài. Vui lòng chia nhỏ tài liệu.' }, 413, cors);
    const specialty = allowedSpecialties[body.specialty] || allowedSpecialties.both;
    const style = body.style === 'readable'
      ? 'Dịch rõ ràng, dễ đọc; chỉ thêm giải thích ngắn trong ngoặc khi thật sự cần thiết.'
      : body.style === 'faithful'
        ? 'Dịch sát nghĩa, bám sát nguyên bản, không tự ý diễn giải hoặc bổ sung thông tin.'
        : 'Dịch chuyên sâu theo văn phong học thuật y khoa, chính xác về giải phẫu và thuật ngữ chẩn đoán hình ảnh.';
    const keepTerms = body.keepTerms ? 'Khi thuật ngữ chuyên ngành quan trọng xuất hiện lần đầu, giữ thuật ngữ tiếng Anh trong ngoặc sau bản dịch tiếng Việt.' : 'Ưu tiên tiếng Việt; chỉ giữ nguyên tên riêng, chữ viết tắt và thuật ngữ không có tương đương phù hợp.';
    const prompt = `Bạn là biên dịch viên y khoa cấp cao, chuyên ngành ${specialty}\nNhiệm vụ: dịch đoạn tiếng Anh sau sang tiếng Việt.\nYêu cầu: ${style} ${keepTerms}\n- Giữ nguyên số liệu, đơn vị, ký hiệu, tên cấu trúc giải phẫu, phân độ, phân loại, chữ viết tắt và tham chiếu.\n- Không suy diễn, không tự thêm khuyến cáo lâm sàng, không bỏ sót nội dung.\n- Giữ các tiêu đề, danh sách và thứ tự đoạn nếu có.\n- Chỉ trả về bản dịch, không mở đầu, không nhận xét.\n\nVĂN BẢN NGUỒN:\n${text}`;
    const model = env.GEMINI_MODEL || 'gemini-3.1-flash-lite';
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${env.GEMINI_API_KEY}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature: 0.2, maxOutputTokens: 8192 } })
    });
    const data = await response.json();
    if (!response.ok) {
      const message = data?.error?.message || `Gemini API trả lỗi ${response.status}`;
      return json({ error: message }, response.status === 429 ? 429 : 502, cors);
    }
    const translation = data?.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('').trim();
    if (!translation) return json({ error: 'AI không trả về bản dịch. Hãy thử lại với đoạn ngắn hơn.' }, 502, cors);
    return json({ translation }, 200, cors);
  } catch (error) {
    return json({ error: error.message || 'Lỗi máy chủ khi dịch.' }, 500, cors);
  }
}
export async function onRequestOptions() {
  return new Response(null, { headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' } });
}
function json(data, status, headers={}) {
  return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...headers } });
}
