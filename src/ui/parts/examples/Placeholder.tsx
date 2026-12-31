"use client";

import { Button, Placeholder } from "../../kit";
import { SampleBoard } from "../StateBoard";

export function PlaceholderExample() {
  return (
    <SampleBoard items={[
      { name: "Empty", width: 440, draw: <Placeholder title="Ще немає проєктів" hint="Почніть з дизайну, набору або файла схеми."><Button variant="primary" icon="plus">Проєкт</Button></Placeholder> },
      { name: "Couldn’t load", width: 440, draw: <Placeholder kind="error" title="Не вдалося завантажити" hint="Перевірте з’єднання з мережею."><Button icon="retry">Спробувати ще раз</Button></Placeholder> },
      { name: "Not found", width: 440, draw: <Placeholder kind="notFound" title="Такої сторінки немає" hint="Можливо, її перенесено або посилання неповне."><Button>На головну</Button></Placeholder> },
      { name: "Nothing found on a page", width: 440, draw: <Placeholder art="noMatch" title="Нічого не знайдено" hint="Спробуйте інший запит або скиньте фільтри."><Button>Скинути фільтри</Button></Placeholder> },
      { name: "Can’t be reached", width: 440, draw: <Placeholder kind="error" art="offline" title="Проєкти зараз недоступні" hint="Перевірте з’єднання з мережею."><Button icon="retry">Спробувати ще раз</Button></Placeholder> },
      { name: "Inside a panel", width: 440, draw: <Placeholder size="sm" art="choose" title="Нічого не вибрано" hint="Виберіть щось у списку, і тут будуть подробиці." /> },
      { name: "Inside a list, nothing found", width: 440, draw: <Placeholder size="sm" art="noMatch" title="Нічого не знайдено"><Button size="sm">Скинути фільтри</Button></Placeholder> },
      { name: "Inside a panel, couldn’t load", width: 440, draw: <Placeholder size="sm" kind="error" title="Не вдалося завантажити"><Button size="sm" icon="retry">Спробувати ще раз</Button></Placeholder> },
      { name: "Inside a panel, can’t be reached", width: 440, draw: <Placeholder size="sm" kind="error" art="offline" title="Запаси зараз недоступні"><Button size="sm" icon="retry">Спробувати ще раз</Button></Placeholder> },
      { name: "Trying again", width: 440, draw: <Placeholder kind="error" title="Не вдалося завантажити" hint="Перевірте з’єднання з мережею."><Button icon="retry" busy>Спробувати ще раз</Button></Placeholder> },
    ]} />
  );
}
