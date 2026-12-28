export class ApiError extends Error {
  constructor(status, message, body) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.body = body;
  }
}

export async function request(path, { method = "GET", body } = {}) {
  const res = await fetch(path, {
    method,
    headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    credentials: "same-origin",
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    /* empty body */
  }
  if (!res.ok) throw new ApiError(res.status, data?.error || `Request failed (${res.status})`, data);
  return data;
}

export const api = {
  getBoard: (id) => request(`/api/boards/${id}`),
  listBoards: () => request("/api/boards"),
  createBoard: (name) => request("/api/boards", { method: "POST", body: { name } }),
  renameBoard: (id, name) => request(`/api/boards/${id}`, { method: "PATCH", body: { name } }),
  deleteBoard: (id) => request(`/api/boards/${id}`, { method: "DELETE" }),
  createColumn: (boardId, body) => request(`/api/boards/${boardId}/columns`, { method: "POST", body }),
  updateColumn: (id, body) => request(`/api/columns/${id}`, { method: "PATCH", body }),
  deleteColumn: (id) => request(`/api/columns/${id}`, { method: "DELETE" }),
  createCard: (columnId, body) => request(`/api/columns/${columnId}/cards`, { method: "POST", body }),
  updateCard: (id, body) => request(`/api/cards/${id}`, { method: "PATCH", body }),
  deleteCard: (id) => request(`/api/cards/${id}`, { method: "DELETE" }),
  moveCard: (id, body) => request(`/api/cards/${id}/move`, { method: "POST", body }),
  lockCard: (id, action) => request(`/api/cards/${id}/lock`, { method: "POST", body: { action } }),
  addMember: (boardId, email) =>
    request(`/api/boards/${boardId}/members`, { method: "POST", body: { email } }),
  removeMember: (boardId, userId) =>
    request(`/api/boards/${boardId}/members/${userId}`, { method: "DELETE" }),
  createInvite: (boardId) => request(`/api/boards/${boardId}/invites`, { method: "POST" }),
  acceptInvite: (token) => request(`/api/invites/${token}/accept`, { method: "POST" }),
};
