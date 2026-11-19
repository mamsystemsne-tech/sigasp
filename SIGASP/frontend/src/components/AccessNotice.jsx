export function AccessNotice({ message = "Vous n'avez pas l'autorisation d'acceder a cette section." }) {
  return (
    <div className="rounded-[28px] border border-amber-200 bg-amber-50 p-6 text-sm text-amber-800 shadow-lg">
      {message}
    </div>
  );
}
