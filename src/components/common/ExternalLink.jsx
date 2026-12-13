export function ExternalLink({ href, children, ...rest }) {
  return <a href={href} target="_blank" rel="noopener" {...rest}>{children}</a>;
}
