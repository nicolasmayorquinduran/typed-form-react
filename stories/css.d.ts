// What Vite loads for the stories: CSS, and any file as text.
declare module "*.css";
declare module "*?raw" {
  const text: string;
  export default text;
}
