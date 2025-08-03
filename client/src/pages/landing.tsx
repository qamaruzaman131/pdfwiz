import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { 
  FileText, 
  Edit, 
  RefreshCw, 
  Combine, 
  GitMerge, 
  Shield, 
  Cloud,
  Upload,
  Play
} from "lucide-react";

export default function Landing() {
  const handleLogin = () => {
    window.location.href = "/api/login";
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Navigation Header */}
      <nav className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-8">
              <div className="flex items-center space-x-2">
                <FileText className="h-8 w-8 text-primary" />
                <span className="text-xl font-bold text-slate-900">PDFTools Pro</span>
              </div>
              <div className="hidden md:flex space-x-6">
                <a href="#features" className="text-slate-600 hover:text-primary transition-colors">
                  Features
                </a>
                <a href="#pricing" className="text-slate-600 hover:text-primary transition-colors">
                  Pricing
                </a>
                <a href="#support" className="text-slate-600 hover:text-primary transition-colors">
                  Support
                </a>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <Button variant="ghost" onClick={handleLogin}>
                Login
              </Button>
              <Button onClick={handleLogin}>
                Get Started
              </Button>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="py-20 pdf-gradient-bg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-5xl font-bold text-slate-900 mb-6">
            Advanced PDF Tools for{" "}
            <span className="text-primary">Every Need</span>
          </h1>
          <p className="text-xl text-slate-600 mb-8 max-w-3xl mx-auto">
            Convert, edit, merge, split, and manage your PDF files with professional-grade tools. 
            Secure, fast, and intuitive PDF processing for individuals and teams.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button size="lg" onClick={handleLogin} className="text-lg px-8 py-4">
              <Upload className="mr-2 h-5 w-5" />
              Start Free Trial
            </Button>
            <Button size="lg" variant="outline" className="text-lg px-8 py-4">
              <Play className="mr-2 h-5 w-5" />
              Watch Demo
            </Button>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-slate-900 mb-4">
              Comprehensive PDF Solutions
            </h2>
            <p className="text-lg text-slate-600">
              Everything you need to work with PDFs, all in one powerful platform
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {/* Feature Cards */}
            <Card className="pdf-card-hover">
              <CardContent className="p-6">
                <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
                  <Edit className="h-6 w-6 text-primary" />
                </div>
                <h3 className="text-xl font-semibold text-slate-900 mb-2">PDF Editing</h3>
                <p className="text-slate-600">
                  Edit text, add annotations, insert images, and modify PDF content with ease.
                </p>
              </CardContent>
            </Card>

            <Card className="pdf-card-hover">
              <CardContent className="p-6">
                <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mb-4">
                  <RefreshCw className="h-6 w-6 text-green-600" />
                </div>
                <h3 className="text-xl font-semibold text-slate-900 mb-2">Format Conversion</h3>
                <p className="text-slate-600">
                  Convert PDFs to Word, Excel, PowerPoint, images, and vice versa.
                </p>
              </CardContent>
            </Card>

            <Card className="pdf-card-hover">
              <CardContent className="p-6">
                <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mb-4">
                  <Combine className="h-6 w-6 text-purple-600" />
                </div>
                <h3 className="text-xl font-semibold text-slate-900 mb-2">Compression</h3>
                <p className="text-slate-600">
                  Reduce file sizes without compromising quality for easier sharing.
                </p>
              </CardContent>
            </Card>

            <Card className="pdf-card-hover">
              <CardContent className="p-6">
                <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center mb-4">
                  <GitMerge className="h-6 w-6 text-orange-600" />
                </div>
                <h3 className="text-xl font-semibold text-slate-900 mb-2">Merge & Split</h3>
                <p className="text-slate-600">
                  Combine multiple PDFs or extract specific pages with precision.
                </p>
              </CardContent>
            </Card>

            <Card className="pdf-card-hover">
              <CardContent className="p-6">
                <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center mb-4">
                  <Shield className="h-6 w-6 text-red-600" />
                </div>
                <h3 className="text-xl font-semibold text-slate-900 mb-2">Security</h3>
                <p className="text-slate-600">
                  Password protect, encrypt, and add digital signatures to your documents.
                </p>
              </CardContent>
            </Card>

            <Card className="pdf-card-hover">
              <CardContent className="p-6">
                <div className="w-12 h-12 bg-indigo-100 rounded-lg flex items-center justify-center mb-4">
                  <Cloud className="h-6 w-6 text-indigo-600" />
                </div>
                <h3 className="text-xl font-semibold text-slate-900 mb-2">Cloud Storage</h3>
                <p className="text-slate-600">
                  Access your files anywhere with secure cloud storage and sync.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>
    </div>
  );
}
