import * as pdfjsLib from 'pdfjs-dist';
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import './style.css';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;

const app = document.querySelector('#app');
app.innerHTML = `
<header class="topbar"><div class="brand-mark">M</div><div><div class="brand">MEDICAL PDF TRANSLATOR</div><div class="tagline">ENGLISH → VIETNAMESE · MEDICAL EDITION</div></div><span class="top-pill">AI TRANSLATION</span></header>
<main>
  <section class="intro"><div class="eyebrow">CÔNG CỤ DỊCH TÀI LIỆU Y KHOA</div><h1>Đọc tài liệu y khoa<br><span>không còn rào cản ngôn ngữ.</span></h1><p>Tải PDF tiếng Anh, dịch bằng AI và đối chiếu song ngữ theo từng trang. Ưu tiên thuật ngữ Chẩn đoán hình ảnh và Giải phẫu học.</p></section>
  <section class="panel setup-panel">
    <div class="section-heading"><div><span class="step">01</span><h2>Tài liệu nguồn</h2></div><span class="muted">PDF có lớp văn bản</span></div>
    <label class="dropzone" id="dropzone"><input id="pdfFile" type="file" accept="application/pdf,.pdf" hidden><span class="upload-icon">↑</span><strong id="fileLabel">Chọn hoặc kéo thả file PDF vào đây</strong><span class="muted">Khuyến nghị tối đa 30 MB · PDF scan cần OCR trước</span><button class="secondary" id="browseBtn" type="button">Chọn file PDF</button></label>
    <div class="settings-grid">
      <label><span class="field-label">Chuyên ngành</span><select id="specialty"><option value="imaging">Chẩn đoán hình ảnh</option><option value="anatomy">Giải phẫu học</option><option value="both" selected>Chẩn đoán hình ảnh + Giải phẫu học</option><option value="general">Y khoa tổng quát</option></select></label>
      <label><span class="field-label">Mức độ dịch</span><select id="style"><option value="expert" selected>Chuyên sâu – chuẩn thuật ngữ y khoa</option><option value="faithful">Sát nghĩa – bám sát nguyên bản</option><option value="readable">Dễ đọc – có giải thích ngắn</option></select></label>
    </div>
    <label class="check-row"><input type="checkbox" id="keepTerms" checked><span>Giữ thuật ngữ tiếng Anh trong ngoặc sau thuật ngữ tiếng Việt khi cần thiết</span></label>
    <div class="actions"><button class="primary" id="translateBtn" disabled>✦　Dịch tài liệu bằng AI</button><span id="status" class="status" aria-live="polite">Chưa có tài liệu</span></div>
    <div class="progress-wrap" id="progressWrap" hidden><div class="progress-track"><div id="progressBar"></div></div><div id="progressText" class="muted small">Đang chuẩn bị…</div></div>
  </section>
  <section class="results" id="results" hidden>
    <div class="result-head"><div><div class="eyebrow">02 · KẾT QUẢ DỊCH</div><h2>Đối chiếu song ngữ</h2><p class="muted" id="summary"></p></div><div class="result-actions"><button class="secondary" id="printBtn">↓ Xuất PDF song ngữ</button><button class="secondary" id="clearBtn">Tài liệu mới</button></div></div>
    <div class="workspace"><aside class="original-pane"><div class="pane-title">PDF GỐC <span id="pageCount"></span></div><iframe id="pdfFrame" title="PDF gốc"></iframe></aside><section class="translation-pane"><div class="pane-title">BẢN DỊCH TIẾNG VIỆT <span id="translatedCount"></span></div><div id="translatedPages"></div></section></div>
    <p class="disclaimer">Lưu ý: Bản dịch do AI tạo ra cần được chuyên gia kiểm tra trước khi sử dụng trong chẩn đoán, điều trị, đào tạo chính thức hoặc quyết định lâm sàng.</p>
  </section>
  <footer><span>MEDICAL PDF TRANSLATOR</span><span>Phiên bản thử nghiệm · Tài liệu được xử lý theo yêu cầu</span></footer>
</main>`;

const $ = (id) => document.getElementById(id);
let selectedFile = null;
let originalUrl = null;
let translated = [];
let sourceName = 'document.pdf';

function setStatus(message, type='') { $('status').textContent = message; $('status').className = `status ${type}`; }
function setProgress(done, total, label) {
  $('progressWrap').hidden = false;
  $('progressBar').style.width = `${total ? Math.round(done / total * 100) : 0}%`;
  $('progressText').textContent = label || `${done} / ${total} đoạn đã dịch`;
}
function selectFile(file) {
  if (!file) return;
  if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) { setStatus('Vui lòng chọn file PDF.', 'error'); return; }
  if (file.size > 30 * 1024 * 1024) { setStatus('File vượt quá 30 MB. Hãy chia nhỏ tài liệu.', 'error'); return; }
  selectedFile = file; sourceName = file.name;
  $('fileLabel').textContent = `${file.name} · ${(file.size/1024/1024).toFixed(2)} MB`;
  $('translateBtn').disabled = false;
  $('results').hidden = true;
  setStatus('Đã nhận tài liệu. Sẵn sàng dịch.', 'success');
}
$('browseBtn').addEventListener('click', () => $('pdfFile').click());
$('pdfFile').addEventListener('change', e => selectFile(e.target.files[0]));
const dropzone = $('dropzone');
for (const event of ['dragenter','dragover']) dropzone.addEventListener(event, e => { e.preventDefault(); dropzone.classList.add('dragging'); });
for (const event of ['dragleave','drop']) dropzone.addEventListener(event, e => { e.preventDefault(); dropzone.classList.remove('dragging'); });
dropzone.addEventListener('drop', e => selectFile(e.dataTransfer.files[0]));

function splitText(text, max=4200) {
  const paragraphs = text.split(/\n+/).map(s=>s.trim()).filter(Boolean);
  const chunks=[]; let current='';
  for (const p of paragraphs) {
    if (p.length > max) {
      if (current) { chunks.push(current); current=''; }
      for (let i=0;i<p.length;i+=max) chunks.push(p.slice(i,i+max));
    } else if ((current + '\n\n' + p).length > max && current) { chunks.push(current); current=p; }
    else current += (current ? '\n\n' : '') + p;
  }
  if (current) chunks.push(current);
  return chunks;
}
async function extractPdf(file) {
  const bytes = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({data: bytes}).promise;
  const pages=[];
  for (let pageNo=1; pageNo<=pdf.numPages; pageNo++) {
    const page = await pdf.getPage(pageNo);
    const content = await page.getTextContent();
    const lines=[]; let current=''; let lastY=null;
    for (const item of content.items) {
      if (!item.str) continue;
      const y = item.transform?.[5] ?? 0;
      if (lastY !== null && Math.abs(y-lastY)>3) { if (current.trim()) lines.push(current.trim()); current=''; }
      current += item.str + (item.hasEOL ? '\n' : ' ');
      lastY=y;
    }
    if (current.trim()) lines.push(current.trim());
    const text = lines.join('\n').replace(/[ \t]+\n/g,'\n').trim();
    pages.push({pageNo, text});
  }
  return pages;
}
async function translateChunk(text, pageNo, chunkNo, totalChunks) {
  const response = await fetch('/api/translate', {
    method:'POST', headers:{'Content-Type':'application/json'},
    body: JSON.stringify({text, specialty:$('specialty').value, style:$('style').value, keepTerms:$('keepTerms').checked, pageNo, chunkNo, totalChunks})
  });
  const data = await response.json().catch(()=>({}));
  if (!response.ok) throw new Error(data.error || `Lỗi máy chủ (${response.status})`);
  return data.translation;
}
$('translateBtn').addEventListener('click', async () => {
  if (!selectedFile) return;
  $('translateBtn').disabled = true; $('results').hidden = true;
  setStatus('Đang đọc PDF…'); $('progressWrap').hidden=false; setProgress(0,1,'Đang trích xuất văn bản từ PDF…');
  try {
    const pages = await extractPdf(selectedFile);
    const emptyPages = pages.filter(p=>!p.text).length;
    const chunks = [];
    for (const page of pages) for (const chunk of splitText(page.text)) chunks.push({pageNo:page.pageNo,text:chunk});
    if (!chunks.length) throw new Error('Không trích xuất được văn bản. Có thể đây là PDF scan; cần OCR trước khi dịch.');
    if (chunks.length > 80) throw new Error(`Tài liệu tạo thành ${chunks.length} đoạn, vượt giới hạn 80 đoạn/lần của bản thử nghiệm. Hãy chia nhỏ PDF.`);
    translated = pages.map(p=>({pageNo:p.pageNo, original:p.text, translation:[], empty:!p.text}));
    let done=0;
    for (const chunk of chunks) {
      const result = await translateChunk(chunk.text, chunk.pageNo, done+1, chunks.length);
      translated.find(p=>p.pageNo===chunk.pageNo).translation.push(result);
      done++; setProgress(done,chunks.length,`Đang dịch đoạn ${done}/${chunks.length} · Trang ${chunk.pageNo}`);
    }
    translated.forEach(p=>p.translation=p.translation.join('\n\n'));
    if (originalUrl) URL.revokeObjectURL(originalUrl);
    originalUrl = URL.createObjectURL(selectedFile);
    $('pdfFrame').src = originalUrl + '#view=FitH';
    renderResults(pages.length, emptyPages);
    setStatus('Dịch hoàn tất.', 'success');
  } catch (error) {
    console.error(error); setStatus(error.message || 'Có lỗi khi dịch.', 'error');
  } finally { $('translateBtn').disabled=false; }
});
function escapeHtml(s) { return s.replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function renderResults(pageCount, emptyPages) {
  $('results').hidden=false; $('summary').textContent=`${sourceName} · ${pageCount} trang · ${emptyPages ? `${emptyPages} trang không có văn bản` : 'Đã trích xuất văn bản'}`;
  $('pageCount').textContent=`${pageCount} trang`; $('translatedCount').textContent=`${translated.filter(p=>p.translation).length} trang đã dịch`;
  $('translatedPages').innerHTML=translated.map(p=>`<article class="page-card"><div class="page-label">TRANG ${p.pageNo}</div>${p.empty ? '<p class="muted">Không phát hiện văn bản có thể trích xuất ở trang này.</p>' : `<div class="bilingual-grid"><div><div class="lang-label">ENGLISH · SOURCE</div><p>${escapeHtml(p.original).replace(/\n/g,'<br>')}</p></div><div><div class="lang-label vi">TIẾNG VIỆT · TRANSLATION</div><p>${escapeHtml(p.translation).replace(/\n/g,'<br>')}</p></div></div>`}</article>`).join('');
  $('results').scrollIntoView({behavior:'smooth',block:'start'});
}
$('printBtn').addEventListener('click',()=>window.print());
$('clearBtn').addEventListener('click',()=>{selectedFile=null;translated=[];$('pdfFile').value='';$('fileLabel').textContent='Chọn hoặc kéo thả file PDF vào đây';$('translateBtn').disabled=true;$('results').hidden=true;$('progressWrap').hidden=true;setStatus('Chưa có tài liệu');if(originalUrl){URL.revokeObjectURL(originalUrl);originalUrl=null;}window.scrollTo({top:0,behavior:'smooth'});});
