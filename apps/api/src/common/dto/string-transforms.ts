/** Dùng với @Transform() của class-transformer để chuẩn hoá input chuỗi trước khi validate. */
type TransformArgs = { value: unknown };

export const trimString = ({ value }: TransformArgs): unknown =>
  typeof value === 'string' ? value.trim() : value;

export const trimAndLowerCase = ({ value }: TransformArgs): unknown =>
  typeof value === 'string' ? value.trim().toLowerCase() : value;
