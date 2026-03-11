import { motion } from "framer-motion";
import Footer from "@/components/Footer";

const TermsPage = () => (
  <main className="min-h-screen bg-background pt-24 pb-12">
    <div className="container mx-auto px-4 max-w-3xl">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="font-display text-3xl font-bold text-foreground mb-2">Terms of Service</h1>
        <p className="text-sm text-muted-foreground mb-8">Last updated: March 11, 2026</p>

        <div className="prose prose-invert max-w-none space-y-6">
          <section>
            <h2 className="font-display text-lg font-semibold text-foreground mb-3">1. Acceptance of Terms</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              By accessing or using Akira+ ("the Service"), you agree to be bound by these Terms of Service. If you do not agree to these terms, please do not use the Service.
            </p>
          </section>

          <section>
            <h2 className="font-display text-lg font-semibold text-foreground mb-3">2. Description of Service</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Akira+ is an anime streaming platform that provides users with access to a curated library of anime content, including but not limited to video streaming, watchlist management, and personalized recommendations.
            </p>
          </section>

          <section>
            <h2 className="font-display text-lg font-semibold text-foreground mb-3">3. User Accounts</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              You must create an account to access certain features. You are responsible for maintaining the confidentiality of your account credentials and for all activities under your account. You must provide accurate and complete information during registration.
            </p>
          </section>

          <section>
            <h2 className="font-display text-lg font-semibold text-foreground mb-3">4. Content and Intellectual Property</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              All content available on Akira+ is protected by copyright and other intellectual property laws. You may not reproduce, distribute, modify, or create derivative works from any content without explicit permission.
            </p>
          </section>

          <section>
            <h2 className="font-display text-lg font-semibold text-foreground mb-3">5. Acceptable Use</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              You agree not to: (a) use the Service for any unlawful purpose; (b) attempt to gain unauthorized access to any part of the Service; (c) interfere with the proper functioning of the Service; (d) share your account with others; (e) use automated tools to access the Service.
            </p>
          </section>

          <section>
            <h2 className="font-display text-lg font-semibold text-foreground mb-3">6. Termination</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              We reserve the right to suspend or terminate your account at any time for violations of these terms or for any other reason at our discretion.
            </p>
          </section>

          <section>
            <h2 className="font-display text-lg font-semibold text-foreground mb-3">7. Limitation of Liability</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              The Service is provided "as is" without warranties of any kind. We shall not be liable for any indirect, incidental, or consequential damages arising from your use of the Service.
            </p>
          </section>

          <section>
            <h2 className="font-display text-lg font-semibold text-foreground mb-3">8. Changes to Terms</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              We may update these Terms from time to time. Continued use of the Service after changes constitutes acceptance of the revised terms. We will notify registered users of significant changes via email.
            </p>
          </section>

          <section>
            <h2 className="font-display text-lg font-semibold text-foreground mb-3">9. Contact</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              For questions about these Terms, please contact us at <a href="mailto:support@sevenstudio.digital" className="text-primary hover:underline">support@sevenstudio.digital</a>.
            </p>
          </section>
        </div>
      </motion.div>
    </div>
    <Footer />
  </main>
);

export default TermsPage;
