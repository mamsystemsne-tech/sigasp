export function GET() {
  return Response.json({ status: "ok", service: "library-web" }, { status: 200 });
}
