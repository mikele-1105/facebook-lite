function mountSettings(prefs, onChange, onRefresh, stats) {
  const element = (tag, text, id) => {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (id) node.id = id;
    return node;
  };
  const button = (id, label, action, icon) => {
    const node = element('button', icon ? '' : label, id);
    node.type = 'button';
    if (icon) {
      node.title = label;
      node.setAttribute('aria-label', label);
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', '0 0 24 24');
      svg.setAttribute('aria-hidden', 'true');
      const path = document.createElementNS(svg.namespaceURI, 'path');
      path.setAttribute('d', icon);
      svg.append(path);
      node.append(svg);
    }
    node.addEventListener('click', action);
    return node;
  };

  const host = element('div', '', 'facebook-lite-settings');
  host.lang = 'vi';
  const root = host.attachShadow({ mode: 'open' });
  const style = element('style', SETTINGS_CSS);
  const toolbar = element('div', '', 'tools');
  toolbar.setAttribute('role', 'group');
  toolbar.setAttribute('aria-label', 'Facebook Lite');
  root.append(style, toolbar);
  document.body.append(host);

  let current = { ...prefs };
  const power = () => onChange({ ...current, enabled: !current.enabled });
  if (!current.enabled) {
    toolbar.append(button('power', 'Bật Lite', power));
    return () => host.remove();
  }

  host.dataset.theme = current.theme;
  let showDialog;
  function refresh() {
    root.querySelector('dialog')?.close();
    onRefresh();
  }
  const open = button('open', 'Cài đặt Facebook Lite', () => {
    showDialog ??= buildDialog();
    showDialog();
  }, 'M3 7h3m4 0h11M3 17h11m4 0h3M6 7a2 2 0 1 0 4 0a2 2 0 1 0-4 0M14 17a2 2 0 1 0 4 0a2 2 0 1 0-4 0');
  open.append('Lite');
  open.setAttribute('aria-haspopup', 'dialog');
  toolbar.append(open,
    button('refresh', 'Làm mới bảng tin', refresh, 'M20 4v6h-6m6 0a8 8 0 1 0 0 5'),
    button('power', 'Dùng Facebook gốc', power, 'M12 2v9M7 5a9 9 0 1 0 10 0'));

  function buildDialog() {
    const dialog = element('dialog', '', 'settings');
    dialog.setAttribute('aria-labelledby', 'title');
    const title = element('h2', 'Facebook Lite', 'title');
    const header = element('header');
    header.append(title, button('close', 'Đóng cài đặt', () => dialog.close(), 'M6 6l12 12M18 6L6 18'));
    const content = element('div', '', 'content');
    const footer = element('footer');
    footer.append(button('restore', 'Dùng Facebook gốc', power), button('refresh-feed', 'Làm mới bảng tin', refresh));
    dialog.append(header, content, footer);
    root.append(dialog);

    const debug = element('section', '', 'debug-stats');
    const readings = element('div');
    readings.setAttribute('aria-live', 'polite');
    debug.append(readings, button('read-stats', 'Cập nhật số liệu', updateStats));
    function updateStats() {
      if (!current.debug || !dialog.open) return;
      const { posts, rendered, hidden, blocked, skippedHints, errors } = stats();
      const summary = element('p', posts + ' bài · ' + rendered + ' đang hiển thị · ' + hidden + ' đã ẩn');
      readings.replaceChildren(summary,element('p','Đã chặn '+blocked+' beacon đo thời gian trong lần tải trang này.'));
      readings.append(element('p','Đã bỏ qua '+skippedHints+' gợi ý tải trước.'));
      if (errors.length) readings.append(element('p', 'Đã tắt do lỗi (' + errors.join(', ') + ')'));
    }

    function addField(name, label, input) {
      const row = element('label', label);
      input.name = name;
      row.append(input);
      content.append(row);
      return row;
    }
    function select(name, label, options) {
      const input = element('select');
      for (const [value, text] of Object.entries(options)) {
        const option = element('option', text);
        option.value = value;
        input.append(option);
      }
      input.value = current[name];
      addField(name, label, input);
    }
    function toggle(name, label) {
      const input = element('input');
      input.type = 'checkbox';
      input.checked = current[name];
      addField(name, label, input);
    }

    content.append(element('h3', 'Giao diện'));
    select('theme', 'Chủ đề', { system: 'Hệ thống', light: 'Sáng', dark: 'Tối' });
    select('density', 'Mật độ', { compact: 'Gọn', normal: 'Vừa', comfortable: 'Thoáng' });
    const width = element('input');
    width.type = 'range';
    width.min = '500';
    width.max = '900';
    width.step = '10';
    width.value = current.width;
    const widthLabel = addField('width', 'Chiều rộng', width);
    const output = element('span', '', 'width-value');
    output.setAttribute('aria-hidden', 'true');
    widthLabel.append(output);
    function displayWidth() {
      output.textContent = width.value + ' px';
      width.setAttribute('aria-valuetext', output.textContent);
    }
    width.addEventListener('input', displayWidth);
    displayWidth();
    select('videoQuality', 'Video ưu tiên', { auto: 'Tự động', 480: '480p', 720: '720p', 1080: '1080p' });

    content.append(element('h3', 'Bảng tin'));
    toggle('layout', 'Bố cục một cột');
    toggle('filters', 'Lọc nội dung thừa');
    toggle('virtual', 'Chỉ hiển thị bài gần vùng xem');
    toggle('media', 'Tối ưu ảnh và video');
    toggle('comments', 'Thu gọn bình luận');
    toggle('manual', 'Làm mới thủ công');
    toggle('background', 'Giảm hoạt động khi chạy nền');
    toggle('prefetch', 'Hạn chế tải trước khi mở trang');
    toggle('telemetry', 'Chặn beacon đo thời gian trang');
    toggle('debug', 'Chẩn đoán hiệu năng');
    content.append(debug);

    function sync() {
      host.dataset.theme = current.theme;
      debug.hidden = !current.debug;
      updateStats();
    }
    content.addEventListener('change', event => {
      const field = event.target;
      if (!field.name) return;
      const value = field.type === 'checkbox' ? field.checked :
        field.type === 'range' ? field.valueAsNumber : field.value;
      current = { ...current, [field.name]: value };
      onChange(current);
      sync();
    });
    sync();
    return () => {
      dialog.showModal();
      updateStats();
    };
  }
  return () => {
    root.querySelector('dialog')?.close();
    host.remove();
  };
}
