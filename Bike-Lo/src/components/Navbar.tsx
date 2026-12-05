import { useState, useEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { User, Menu } from "lucide-react";
import Logo from "@/components/brand/Logo";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  SheetClose,
} from "@/components/ui/sheet";

const navLinks = [
  { to: "/buy", label: "Buy" },
  { to: "/sell", label: "Sell" },
  { to: "/parts", label: "Spare Parts" },
  { to: "/insurance", label: "Insurance" },
  { to: "/about", label: "About Us" },
];

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-red";

export default function Navbar() {
  const location = useLocation();
  const [isVisible, setIsVisible] = useState(true);
  const lastScrollY = useRef(0);
  const { isAuthenticated, user } = useAuth();

  useEffect(() => {
    const handleScroll = () => {
      const y = window.scrollY;
      const last = lastScrollY.current;
      if (y < last || y < 10) setIsVisible(true);
      else if (y > last && y > 100) setIsVisible(false);
      lastScrollY.current = y;
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const isActive = (path: string) =>
    location.pathname === path || location.pathname.startsWith(`${path}/`);

  // Guests see every link; admins get one more.
  const links = user?.role === "admin" ? [...navLinks, { to: "/admin", label: "Admin" }] : navLinks;

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 border-b border-line bg-white/85 backdrop-blur transition-transform duration-300 motion-reduce:transition-none",
        isVisible ? "translate-y-0" : "-translate-y-full"
      )}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6">
        <Link
          to="/"
          aria-label="2TruePrice home"
          className={cn("flex shrink-0 items-center rounded-sm", focusRing)}
        >
          <Logo variant="horizontal" className="h-10 w-auto object-contain" />
        </Link>

        <nav aria-label="Main" className="hidden flex-1 items-center justify-center gap-1 md:flex">
          {links.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              aria-current={isActive(link.to) ? "page" : undefined}
              className={cn(
                "inline-flex h-9 items-center rounded-md px-3 text-[17px] font-bold transition-colors hover:text-brand-red",
                focusRing,
                isActive(link.to) ? "text-brand-red" : "text-brand-ink"
              )}
              style={{ fontFamily: "var(--font-display)" }}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto hidden shrink-0 items-center gap-2 md:flex">
          {!isAuthenticated ? (
            <>
              <Button asChild variant="ghost" className="h-9 px-4 text-[17px] font-bold" style={{ fontFamily: "var(--font-display)" }}>
                <Link to="/login">Sign In</Link>
              </Button>
              <Button asChild className="h-9 px-4 text-[17px] font-bold" style={{ fontFamily: "var(--font-display)" }}>
                <Link to="/signup">Sign Up</Link>
              </Button>
            </>
          ) : (
            <Button
              asChild
              variant="ghost"
              className={cn("h-9 gap-2 px-4 text-[17px] font-bold", isActive("/profile") && "text-brand-red")}
              style={{ fontFamily: "var(--font-display)" }}
            >
              <Link to="/profile">
                <User className="h-4 w-4" aria-hidden="true" />
                {user?.name?.split(" ")[0] || "Profile"}
              </Link>
            </Button>
          )}
        </div>

        <div className="ml-auto flex md:hidden">
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Open menu">
                <Menu className="h-6 w-6" aria-hidden="true" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[300px] sm:w-[400px]">
              <SheetHeader>
                <SheetTitle className="text-left">
                  <Logo variant="horizontal" className="h-10 w-auto object-contain" />
                  <span className="sr-only">2TruePrice menu</span>
                </SheetTitle>
              </SheetHeader>
              <div className="flex flex-col gap-4 px-4 py-6">
                <nav aria-label="Mobile" className="flex flex-col gap-1">
                  {links.map((link) => (
                    <SheetClose asChild key={link.to}>
                      <Link
                        to={link.to}
                        aria-current={isActive(link.to) ? "page" : undefined}
                        className={cn(
                          "flex min-h-11 items-center rounded-md px-4 text-xl font-bold transition-colors hover:bg-surface-2",
                          focusRing,
                          isActive(link.to) ? "bg-surface-2 text-brand-red" : "text-brand-ink"
                        )}
                        style={{ fontFamily: "var(--font-display)" }}
                      >
                        {link.label}
                      </Link>
                    </SheetClose>
                  ))}
                </nav>
                <div className="flex flex-col gap-3 border-t border-line pt-6">
                  {!isAuthenticated ? (
                    <>
                      <SheetClose asChild>
                        <Button asChild variant="outline" className="h-11 justify-start text-lg font-bold" style={{ fontFamily: "var(--font-display)" }}>
                          <Link to="/login">Sign In</Link>
                        </Button>
                      </SheetClose>
                      <SheetClose asChild>
                        <Button asChild className="h-11 justify-start text-lg font-bold" style={{ fontFamily: "var(--font-display)" }}>
                          <Link to="/signup">Sign Up</Link>
                        </Button>
                      </SheetClose>
                    </>
                  ) : (
                    <SheetClose asChild>
                      <Button asChild variant="outline" className="h-11 justify-start gap-2 text-lg font-bold" style={{ fontFamily: "var(--font-display)" }}>
                        <Link to="/profile">
                          <User className="h-4 w-4" aria-hidden="true" />
                          {user?.name || "Profile"}
                        </Link>
                      </Button>
                    </SheetClose>
                  )}
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
