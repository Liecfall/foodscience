type AuthError = { code?: string; status?: number } | null;
type Dependencies = {
  origin: string;
  getUser: (
    jwt: string,
  ) => Promise<{ data: { user: { id: string } | null }; error: AuthError }>;
  deleteUser: (id: string) => Promise<{ error: AuthError }>;
};

export function createDeleteAccountHandler(
  { origin, getUser, deleteUser }: Dependencies,
) {
  const cors = {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Headers":
      "authorization, apikey, x-client-info, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
    "Cache-Control": "no-store",
  };
  function reply(status: number, data: object, headers: HeadersInit = {}) {
    return Response.json(data, { status, headers });
  }
  function failed(status: number) {
    return reply(
      status,
      { error: "Account deletion could not be confirmed." },
      cors,
    );
  }

  return async function handle(request: Request) {
    if (request.headers.get("Origin") !== origin) {
      return reply(403, { error: "Forbidden." }, {
        Vary: "Origin",
        "Cache-Control": "no-store",
      });
    }
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors });
    }
    if (request.method !== "POST") {
      return reply(405, { error: "Method not allowed." }, {
        ...cors,
        Allow: "POST, OPTIONS",
      });
    }

    const jwt = request.headers.get("Authorization")?.match(/^Bearer\s+(\S+)$/i)
      ?.[1];
    if (!jwt) return failed(401);
    try {
      const { data, error } = await getUser(jwt);
      if (error && (!error.status || error.status >= 500)) return failed(502);
      if (error || !data.user?.id) return failed(401);

      const deletion = await deleteUser(data.user.id);
      if (deletion.error && deletion.error.code !== "user_not_found") {
        return failed(502);
      }
      return reply(200, { data: { deleted: true } }, cors);
    } catch {
      return failed(502);
    }
  };
}
