ael.registerSettings('示例扩展', container => {
  const page = document.createElement('div');
  page.className = 'p-6 w-full max-w-2xl mx-auto text-foreground';

  const title = document.createElement('h2');
  title.className = 'm-0 text-2xl font-medium';
  title.textContent = '示例扩展';
  const status = document.createElement('p');
  status.className = 'mt-2 text-muted-foreground';
  status.textContent = '接入成功。点击下方按钮测试交互。';

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'mt-4 cursor-pointer rounded-lg border border-border px-3 py-1 hover:bg-sidebar-muted';
  button.textContent = '测试交互';
  const check = () => { status.textContent = '交互正常'; };
  button.addEventListener('click', check);
  page.append(title, status, button);
  container.append(page);
  return () => {
    button.removeEventListener('click', check);
    page.remove();
  };
});
