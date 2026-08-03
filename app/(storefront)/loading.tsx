export default function StorefrontLoading() {
  return (
    <main className="min-h-screen bg-[#FAFAFA] px-6 py-16 md:px-16">
      <div className="mx-auto max-w-[1440px] animate-pulse space-y-8">
        <div className="h-8 w-48 bg-black/5" />
        <div className="h-[48vh] w-full bg-black/5" />
        <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
          {[0, 1, 2, 3].map((item) => <div key={item} className="aspect-[4/5] bg-black/5" />)}
        </div>
      </div>
    </main>
  );
}
