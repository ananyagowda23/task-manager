import React from 'react';

// Reusable Navigation Item
const NavItem = ({ label, active = false }: { label: string; active?: boolean }) => (
  <button className={`w-full text-left p-3 rounded-[14px] font-[400] text-[16px] transition-colors ${
    active
      ? 'bg-[#F5B8DA] text-[#141414] font-[600]'
      : 'text-white hover:bg-[#2a2a2a]'
  }`}>
    {label}
  </button>
);

// Sidebar Component
const Sidebar = () => (
  <nav className="bg-[#141414] text-white rounded-[24px] p-6 flex flex-col gap-[6px]" style={{ flex: '1 0 180px', maxWidth: '100%' }}>
    <div className="font-['Pacifico',cursive] text-[28px] pb-[18px] px-2">my room ✿</div>
    <NavItem label="Home" active />
    <NavItem label="Health & hygiene" />
    <NavItem label="Study" />
    <NavItem label="Roadmap" />
    <NavItem label="Internship" />
    <NavItem label="Journal" />
    <NavItem label="Vision board" />
  </nav>
);

// Generic Card
const Card = ({ children, className = "", bgColor = "#fff" }: { children: React.ReactNode, className?: string, bgColor?: string }) => (
  <section className={`rounded-[22px] p-[20px] ${className}`} style={{ backgroundColor: bgColor }}>
    {children}
  </section>
);

export default function DesignSystemPreview() {
  return (
    <div className="min-h-screen p-[20px] flex flex-row gap-[20px] items-start" style={{ fontFamily: 'Manrope, sans-serif' }}>
      {/* Sidebar */}
      <Sidebar />

      {/* Main Column */}
      <main className="flex flex-col gap-[16px]" style={{ flex: '999 1 500px', minWidth: 0 }}>
        <header className="flex flex-col mb-[16px]">
          <h1 className="font-['Pacifico',cursive] text-[38px] text-[#141414] m-0">Good morning, Ananya</h1>
          <p className="text-[16px] m-0 mt-[6px]">8 of 8 little things done today.</p>
        </header>

        {/* Rows */}
        <div className="flex flex-wrap gap-[16px]">
          <Card className="flex-1 min-w-[180px]" bgColor="#141414">
            <h2 className="text-white text-[18px] font-bold m-0 mb-[12px]">Streak</h2>
            <div className="font-['Pixelify_Sans',monospace] text-[48px] text-[#F5D867]">7 days</div>
          </Card>
          <Card className="flex-[2] min-w-[300px]" bgColor="#fff">
            <h2 className="text-[#141414] text-[18px] font-bold m-0 mb-[12px]">My week</h2>
            {/* Simple placeholder for graph */}
            <div className="h-[100px] w-full bg-neutral-100 rounded-lg flex items-center justify-center text-neutral-400">Weekly Line Graph</div>
          </Card>
        </div>

        <div className="flex flex-wrap gap-[16px]">
          <Card className="flex-[1] min-w-[240px]" bgColor="#B6CBEA">
            <h2 className="text-[#141414] text-[18px] font-bold m-0 mb-[8px]">Study timer</h2>
            <div className="font-['Pixelify_Sans',monospace] text-[52px] text-[#141414] my-[8px]">00:00:00</div>
          </Card>
          <Card className="flex-[1] min-w-[240px]" bgColor="#F5D867">
            <h2 className="text-[#141414] text-[18px] font-bold m-0 mb-[12px]">Water tracker</h2>
          </Card>
        </div>
      </main>

      {/* Right Column */}
      <aside className="flex flex-col gap-[16px]" style={{ flex: '1 1 270px', width: '272px' }}>
        <Card bgColor="#F5B8DA" className="text-center">
          <h2 className="font-['Pacifico',cursive] text-[28px] m-0 text-[#141414]">Mochi</h2>
          <div className="my-[6px] font-semibold">So happy with you!</div>
        </Card>
        <Card bgColor="#fff">
          <h2 className="text-[#141414] text-[18px] font-bold m-0 mb-[12px]">Tonight</h2>
        </Card>
      </aside>
    </div>
  );
}
