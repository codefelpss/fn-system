import { Link } from "react-router-dom";

import { MarbleBackground } from "@/components/layout/MarbleBackground";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="relative flex min-h-screen items-center justify-center px-4">
      <MarbleBackground />
      <div className="relative z-10 text-center">
        <p className="font-serif text-7xl font-semibold text-primary">404</p>
        <h1 className="mt-2 text-xl font-medium">Página não encontrada</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          O endereço que você tentou acessar não existe.
        </p>
        <Button asChild className="mt-6">
          <Link to="/dashboard">Voltar ao início</Link>
        </Button>
      </div>
    </div>
  );
}
