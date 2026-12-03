import { Board, PageBody } from '../components/Board';
import { CONTACTS, CONTACT_EMAIL } from '../utils/contact';

function Contact() {
  return (
    <>
      <Board>
        <h1 className="page-title">Liên hệ</h1>
        <p className="mt-2 text-board-muted">
          Nếu có bất kỳ ý kiến hoặc báo lỗi về GPA Calculator, đừng ngần ngại liên hệ qua email hay Facebook của mình nhé.
        </p>
      </Board>
      <PageBody>
        <ul className="sheet divide-y divide-line">
          {CONTACTS.map(({ id, label, value, action, href, icon: Icon }) => (
            <li key={id}>
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="flex flex-wrap items-center gap-x-4 gap-y-1 px-2 py-4 transition-colors duration-150 hover:bg-subtle"
              >
                <Icon className="h-6 w-6 shrink-0" aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <span className="block text-fg-muted">{label}</span>
                  <span className="block break-all text-base font-bold">{value}</span>
                </span>
                <span className="link basis-full pl-10 sm:basis-auto sm:pl-0">{action}</span>
              </a>
            </li>
          ))}
        </ul>
      </PageBody>
    </>
  );
}

export default Contact;
