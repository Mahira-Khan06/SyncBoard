export async function getSession(request) {
  const baseUrl = process.env.NEXTAUTH_URL || "http://localhost:3000";

  const cookieHeader = request.headers.get("cookie") || "";
  
  const res = await fetch(`${baseUrl}/api/auth/session`, {
    headers: {
      cookie: cookieHeader,
    },
  });
  
  if (!res.ok) return null;
  
  const session = await res.json();
  
  // Return null if empty session object
  if (!session || !session.user) return null;
  
  return session;
}