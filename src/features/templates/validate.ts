export const MIN_PHOTOS = 8;
export const MAX_PHOTOS = 16;

export interface TemplateValidationResult {
  valid: boolean;
  titleOk: boolean;
  countOk: boolean;
  evenOk: boolean;
  namesOk: boolean;
  errors: string[];
}

export function validateTemplate(
  title: string,
  items: { name: string }[],
): TemplateValidationResult {
  const errors: string[] = [];
  const trimmedTitle = title.trim();
  const count = items.length;

  const titleOk = trimmedTitle.length > 0;
  if (!titleOk) {
    errors.push('Укажите название шаблона');
  }

  const countOk = count >= MIN_PHOTOS && count <= MAX_PHOTOS;
  if (count < MIN_PHOTOS) {
    errors.push(`Нужно минимум ${MIN_PHOTOS} фото (сейчас ${count})`);
  } else if (count > MAX_PHOTOS) {
    errors.push(`Максимум ${MAX_PHOTOS} фото (сейчас ${count})`);
  }

  const evenOk = count > 0 && count % 2 === 0;
  if (count > 0 && !evenOk) {
    errors.push(`Количество фото должно быть чётным (сейчас ${count})`);
  }

  const namesOk =
    count > 0 &&
    items.every((item) => {
      const letters = item.name.trim().replace(/\s+/g, '');
      return letters.length >= 2;
    });

  if (count > 0 && !namesOk) {
    errors.push('Подпишите каждое фото (минимум 2 символа)');
  }

  return {
    valid: titleOk && countOk && evenOk && namesOk,
    titleOk,
    countOk,
    evenOk,
    namesOk,
    errors,
  };
}
