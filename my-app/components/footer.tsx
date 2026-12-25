export default function Footer() {
    return (
        <footer className="mt-auto w-full border-t border-line bg-white text-sm text-gray">
            <div className="mx-auto flex max-w-screen-2xl flex-wrap justify-between gap-2 px-gutter py-6">
                <span>© {new Date().getFullYear()} Poolerz. All rights reserved.</span>
                <span>Powered by <strong className="text-brand">JDA @ GT</strong></span>
            </div>
        </footer>
    );
}
