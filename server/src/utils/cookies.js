export function readCookie(req, name) {
  const cookies = (req.headers.cookie || '').split('; ');
  const cookie = cookies.find((entry) => entry.startsWith(`${name}=`));
  return cookie?.slice(name.length + 1);
}
