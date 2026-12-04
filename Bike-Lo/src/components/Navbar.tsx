import { useState, useEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuList,
} from "@/components/ui/navigation-menu";
import { cn } from "@/lib/utils";
import { useTheme } from "@/hooks/use-theme";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { User, Menu } from "lucide-react";
import logoDark from "@/assets/brand/logo-horizontal.svg";
import logoLight from "@/assets/brand/logo-horizontal.svg";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

export default function Navbar() {
  const location = useLocation();
  const [isVisible, setIsVisible] = useState(true);
  const lastScrollY = useRef(0);
  const { resolvedTheme } = useTheme();
  const { isAuthenticated, user } = useAuth();

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      const last = lastScrollY.current;

      // Show navbar when scrolling up or at top
      if (currentScrollY < last || currentScrollY < 10) {
        setIsVisible(true);
      }
      // Hide navbar when scrolling down (after 100px)
      else if (currentScrollY > last && currentScrollY > 100) {
        setIsVisible(false);
      }

      lastScrollY.current = currentScrollY;
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const isActive = (path: string) => location.pathname === path;

  const navLinks = [
    { to: "/buy", label: "Buy" },
    { to: "/sell", label: "Sell" },
    { to: "/service", label: "Service" },
    { to: "/parts", label: "Spare Parts" },
    { to: "/about", label: "About Us" },
  ];

  // Show nav links when authenticated; add Admin link for admin role.
  const visibleNavLinks = isAuthenticated
    ? (() => {
      const base = [...navLinks];
      if (user && user.role === "admin") {
        base.push({ to: "/admin", label: "Admin" });
      }
      return base;
    })()
    : [];

  return (
    <nav
      className={cn(
        "fixed top-0 left-0 right-0 z-50 transition-transform duration-300",
        isVisible ? "translate-y-0" : "-translate-y-full"
      )}
      style={{ background: 'transparent' }}
    >
      <div className="container mx-auto px-4">
        <div className="flex h-16 items-center relative">
          {/* Left: Logo */}
          <div className="flex-shrink-0 z-10">
            <Link
              to="/"
              className="flex items-center hover:opacity-80 transition-opacity"
            >
              <img
                src={resolvedTheme === 'dark' ? logoLight : logoDark}
                alt="2TruePrice"
                className="h-9 md:h-10 w-auto object-contain mt-2"
              />
            </Link>
          </div>

          {/* Center: Navigation Links (Desktop) */}
          {visibleNavLinks.length > 0 && (
            <div className="hidden md:flex flex-1 items-center justify-center absolute left-1/2 transform -translate-x-1/2 z-0">
              <NavigationMenu>
                <NavigationMenuList>
                  {visibleNavLinks.map((link) => (
                    <NavigationMenuItem key={link.to}>
                      <Link
                        to={link.to}
                        className={cn(
                          "group inline-flex h-9 w-max items-center justify-center rounded-md px-4 py-2 text-[15px] font-bold transition-colors hover:text-[#E10600] focus:outline-none disabled:pointer-events-none disabled:opacity-50",
                          isActive(link.to)
                            ? "text-[#E10600]"
                            : resolvedTheme === 'dark' ? "text-white" : "text-black"
                        )}
                        style={{ fontFamily: "var(--font-display)" }}
                      >
                        {link.label}
                      </Link>
                    </NavigationMenuItem>
                  ))}
                </NavigationMenuList>
              </NavigationMenu>
            </div>
          )}

          {/* Right: Auth Buttons / Profile / Theme Toggle (Desktop) */}
          <div className="hidden md:flex flex-shrink-0 items-center gap-3 ml-auto z-10">
            {!isAuthenticated ? (
              <>
                <Link to="/login" className="flex items-center">
                  <Button
                    variant="ghost"
                    className={cn(
                      "text-[15px] font-bold h-9 px-4",
                      resolvedTheme === 'dark' ? "text-white hover:text-[#E10600]" : "text-black hover:text-[#E10600]"
                    )}
                    style={{ fontFamily: "var(--font-display)" }}
                  >
                    Sign In
                  </Button>
                </Link>
                <Link to="/signup" className="flex items-center">
                  <Button
                    className="text-[15px] font-bold h-9 px-4"
                    style={{
                      backgroundColor: '#E10600',
                      fontFamily: "var(--font-display)"
                    }}
                  >
                    Sign Up
                  </Button>
                </Link>
              </>
            ) : (
              <Link to="/profile" className="flex items-center">
                <Button
                  variant="ghost"
                  className={cn(
                    "text-[15px] font-bold h-9 px-4 flex items-center gap-2",
                    isActive('/profile')
                      ? "text-[#E10600]"
                      : resolvedTheme === 'dark' ? "text-white hover:text-[#E10600]" : "text-black hover:text-[#E10600]"
                  )}
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  <User className="w-4 h-4" />
                  {user?.name?.split(' ')[0] || 'Profile'}
                </Button>
              </Link>
            )}
          </div>

          {/* Mobile Menu */}
          <div className="flex md:hidden flex-shrink-0 items-center gap-2 ml-auto z-10">
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="md:hidden">
                  <Menu className="h-6 w-6" />
                  <span className="sr-only">Toggle Menu</span>
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-[300px] sm:w-[400px]">
                <SheetHeader>
                  <SheetTitle className="text-left">
                    <img
                      src={resolvedTheme === 'dark' ? logoLight : logoDark}
                      alt="2TruePrice"
                      className="h-9 md:h-10 w-auto object-contain mt-2"
                    />
                  </SheetTitle>
                </SheetHeader>
                <div className="flex flex-col gap-4 py-8">
                  <nav className="flex flex-col gap-2">
                    {visibleNavLinks.map((link) => (
                      <Link
                        key={link.to}
                        to={link.to}
                        className={cn(
                          "px-4 py-3 rounded-md text-lg font-bold transition-colors hover:bg-gray-100 dark:hover:bg-gray-800",
                          isActive(link.to)
                            ? "text-[#E10600] bg-red-50 dark:bg-red-900/20"
                            : resolvedTheme === 'dark' ? "text-white" : "text-black"
                        )}
                        style={{ fontFamily: "var(--font-display)" }}
                      >
                        {link.label}
                      </Link>
                    ))}
                  </nav>

                  <div className="mt-8 pt-6 border-t border-gray-200 dark:border-gray-800 flex flex-col gap-3">
                    {!isAuthenticated ? (
                      <>
                        <Link to="/login" className="w-full">
                          <Button
                            variant="outline"
                            className="w-full justify-start text-[15px] font-bold h-12"
                            style={{ fontFamily: "var(--font-display)" }}
                          >
                            Sign In
                          </Button>
                        </Link>
                        <Link to="/signup" className="w-full">
                          <Button
                            className="w-full justify-start text-[15px] font-bold h-12"
                            style={{
                              backgroundColor: '#E10600',
                              fontFamily: "var(--font-display)"
                            }}
                          >
                            Sign Up
                          </Button>
                        </Link>
                      </>
                    ) : (
                      <Link to="/profile" className="w-full">
                        <Button
                          variant="outline"
                          className={cn(
                            "w-full justify-start text-[15px] font-bold h-12 flex items-center gap-2",
                            isActive('/profile') && "text-[#E10600] border-[#E10600]"
                          )}
                          style={{ fontFamily: "var(--font-display)" }}
                        >
                          <User className="w-4 h-4" />
                          {user?.name || 'Profile'}
                        </Button>
                      </Link>
                    )}
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </nav>
  );
}

