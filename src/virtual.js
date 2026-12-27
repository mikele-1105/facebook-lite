function virtualModule(main) {
  // Facebook already recycles data-virtualized slots. A second height estimate
  // there can fight the site's scroll anchoring.
  if (!CSS.supports('content-visibility','auto')) throw Error('content-visibility');
  main.setAttribute('data-fbl-virtual','');
  return () => main.removeAttribute('data-fbl-virtual');
}

function renderedRow(row) {
  // Query visibility only for diagnostics, never during scrolling.
  const content = row.firstElementChild || row;
  return !content.checkVisibility || content.checkVisibility({contentVisibilityAuto:true});
}
