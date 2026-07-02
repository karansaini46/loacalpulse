import { NavBar } from './_components/NavBar';
import { Footer } from './_components/Footer';

export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col font-sans bg-white text-gray-900 selection:bg-indigo-100 selection:text-indigo-900">
      <NavBar />
      <main className="flex-1">
        {children}
      </main>
      <Footer />
    </div>
  );
}
