import Footer from "../components/Footer";
import Header from "../components/Header";

export default function AccountLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <Header />
      <main className="min-h-[70vh] bg-[#fafafa]">{children}</main>
      <Footer />
    </>
  );
}
