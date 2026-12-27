import { Link, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import { Button } from "@/components/ui/button";
import { Home } from "lucide-react";

const NotFound = () => {
  const location = useLocation();
  const { language } = useLanguage();
  const isAr = language === "ar";

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <div className="text-center space-y-4" dir={isAr ? "rtl" : "ltr"}>
        <h1 className="text-5xl font-bold">404</h1>
        <p className="text-xl text-muted-foreground">
          {isAr ? "الصفحة غير موجودة" : "Page not found"}
        </p>
        <p className="text-sm text-muted-foreground max-w-sm mx-auto">
          {isAr
            ? "الرابط الذي فتحته غير صحيح أو تم نقل الصفحة."
            : "The link you opened is wrong or the page has moved."}
        </p>
        <Button asChild className="gap-2">
          <Link to="/">
            <Home className="w-4 h-4" />
            {isAr ? "الرئيسية" : "Home"}
          </Link>
        </Button>
      </div>
    </div>
  );
};

export default NotFound;
