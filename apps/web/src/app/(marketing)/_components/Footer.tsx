import Link from 'next/link';

export function Footer() {
  return (
    <footer className="bg-gray-50 border-t border-gray-100 py-12">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row justify-between items-center gap-6">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 bg-blue-600 rounded flex items-center justify-center">
            <div className="w-2 h-2 bg-white rounded-full" />
          </div>
          <span className="text-lg font-bold text-gray-900">LocalPulse</span>
        </div>
        
        <div className="flex gap-6 text-sm font-medium text-gray-500">
          <Link href="#features" className="hover:text-gray-900 transition-colors">Features</Link>
          <Link href="#pricing" className="hover:text-gray-900 transition-colors">Pricing</Link>
          <Link href="/terms" className="hover:text-gray-900 transition-colors">Terms</Link>
          <Link href="/privacy" className="hover:text-gray-900 transition-colors">Privacy</Link>
        </div>

        <div className="flex gap-4 text-gray-400 text-sm font-medium">
          <a href="#" className="hover:text-gray-900 transition-colors">Twitter</a>
          <a href="#" className="hover:text-gray-900 transition-colors">GitHub</a>
          <a href="#" className="hover:text-gray-900 transition-colors">LinkedIn</a>
        </div>
      </div>
      <div className="mt-8 text-center text-sm text-gray-400">
        Made for small businesses. &copy; {new Date().getFullYear()} LocalPulse Inc. All rights reserved.
      </div>
    </footer>
  );
}
