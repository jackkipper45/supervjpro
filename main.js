import * as pdfjsLib from 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.2.67/pdf.min.mjs';

pdfjsLib.GlobalWorkerOptions.workerSrc =
	'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.2.67/pdf.worker.min.mjs';

const fileInput = document.querySelector('#pdfFiles');
const baselineSelect = document.querySelector('#baselineSelect');
const compareBtn = document.querySelector('#compareBtn');
const statusEl = document.querySelector('#status');
const resultsEl = document.querySelector('#results');

let loadedFiles = [];

const normalizeLine = line => line.replace(/\s+/g, ' ').trim();

async function extractPdfText(file) {
	const data = await file.arrayBuffer();
	const loadingTask = pdfjsLib.getDocument({ data });
	const pdf = await loadingTask.promise;
	const pageTexts = [];

	for (let pageNum = 1; pageNum <= pdf.numPages; pageNum += 1) {
		const page = await pdf.getPage(pageNum);
		const content = await page.getTextContent();
		const line = content.items
			.map(item => item.str)
			.join(' ')
			.replace(/\s+/g, ' ')
			.trim();
		pageTexts.push(line);
	}

	const allText = pageTexts.join('\n');
	const lines = allText
		.split(/[.!?\n]+/)
		.map(normalizeLine)
		.filter(Boolean);

	return {
		name: file.name,
		pages: pdf.numPages,
		lines,
	};
}

function computeDiff(baseLines, targetLines) {
	const baseSet = new Set(baseLines);
	const targetSet = new Set(targetLines);

	const removed = baseLines.filter(line => !targetSet.has(line));
	const added = targetLines.filter(line => !baseSet.has(line));

	return {
		added,
		removed,
	};
}

function renderResults(baselineName, comparisons) {
	if (!comparisons.length) {
		resultsEl.className = 'results empty';
		resultsEl.textContent = 'Không có file nào để so sánh với baseline.';
		return;
	}

	resultsEl.className = 'results';
	resultsEl.innerHTML = `
		<div class="baseline-card">
			<strong>Baseline:</strong> ${baselineName}
		</div>
		${comparisons
			.map(
				item => `
					<article class="result-card">
						<h3>${item.name}</h3>
						<p>Trang: ${item.pages} | +${item.diff.added.length} câu thêm | -${item.diff.removed.length} câu bị bỏ</p>
						<div class="diff-grid">
							<section>
								<h4>Câu thêm mới</h4>
								<ul>
									${(item.diff.added.slice(0, 8) || [])
										.map(line => `<li>${line}</li>`)
										.join('') || '<li>Không phát hiện</li>'}
								</ul>
							</section>
							<section>
								<h4>Câu bị xóa</h4>
								<ul>
									${(item.diff.removed.slice(0, 8) || [])
										.map(line => `<li>${line}</li>`)
										.join('') || '<li>Không phát hiện</li>'}
								</ul>
							</section>
						</div>
					</article>
				`,
			)
			.join('')}
	`;
}

function updateStatus(message, isError = false) {
	statusEl.textContent = message;
	statusEl.classList.toggle('error', isError);
}

fileInput.addEventListener('change', () => {
	const files = Array.from(fileInput.files || []);
	loadedFiles = files;

	if (files.length < 2) {
		baselineSelect.innerHTML = '<option>Chưa có file</option>';
		baselineSelect.disabled = true;
		compareBtn.disabled = true;
		updateStatus('Hãy tải lên tối thiểu 2 file PDF.');
		return;
	}

	baselineSelect.innerHTML = files
		.map((file, index) => `<option value="${index}">${file.name}</option>`)
		.join('');

	baselineSelect.disabled = false;
	compareBtn.disabled = false;
	updateStatus(`Đã tải ${files.length} file. Chọn baseline rồi bấm "So sánh ngay".`);
});

compareBtn.addEventListener('click', async () => {
	if (loadedFiles.length < 2) {
		updateStatus('Cần ít nhất 2 file PDF để so sánh.', true);
		return;
	}

	compareBtn.disabled = true;
	updateStatus('Đang đọc nội dung PDF, vui lòng chờ...');
	resultsEl.className = 'results empty';
	resultsEl.textContent = 'Đang xử lý...';

	try {
		const parsed = await Promise.all(loadedFiles.map(file => extractPdfText(file)));
		const baselineIndex = Number(baselineSelect.value || 0);
		const baseline = parsed[baselineIndex];
		const comparisons = parsed
			.map((item, index) => ({ item, index }))
			.filter(({ index }) => index !== baselineIndex)
			.map(({ item }) => ({
				name: item.name,
				pages: item.pages,
				diff: computeDiff(baseline.lines, item.lines),
			}));

		renderResults(baseline.name, comparisons);
		updateStatus('So sánh hoàn tất. Đây là bản demo text-diff cơ bản.');
	} catch (error) {
		console.error(error);
		resultsEl.className = 'results empty';
		resultsEl.textContent = 'Không thể đọc một hoặc nhiều file PDF.';
		updateStatus('Lỗi khi xử lý PDF. Hãy thử file khác hoặc PDF có text layer.', true);
	} finally {
		compareBtn.disabled = false;
	}
});
