import Navbar from './Navbar/Navbar';
import Footer from './Footer/Footer';
import Chatbot from './Chatbot/Chatbot';
function Layout({ children }) {
  return (
    <div className="layout-wrapper" style={{ 
      display: "flex", 
      flexDirection: "column", 
      minHeight: "100vh", /* Required to allow the page to grow */
      width: "100%",
      overflowY: "auto" /* Forces the wrapper to handle the scroll if body fails */
    }}>
      <Navbar />
      
      <main style={{ flex: "1 0 auto", width: "100%" }}>
        {children}
      </main>
      <Chatbot/>
      <Footer />
    </div>
  );
}

export default Layout;