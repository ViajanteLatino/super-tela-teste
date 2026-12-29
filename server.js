// Super Tela IPTV — página de teste de 6 horas
// App Node.js sem dependências externas (só módulos internos + fetch).
// A chave da API fica SOMENTE no servidor (variáveis de ambiente).
// Nunca coloque a chave neste arquivo nem na página.

const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const PORT = Number(process.env.PORT) || 3000;

// Configuração do painel (vem das variáveis de ambiente da hospedagem)
const PANEL_BASE_URL = (process.env.PANEL_BASE_URL || "").replace(/\/+$/, "");
const PANEL_USERNAME = process.env.PANEL_USERNAME || "";
const PANEL_API_KEY = process.env.PANEL_API_KEY || "";

// Pacotes (bouquets) do teste: 25 = Completo + Adultos, 31 = For Man (LGBTQIA+)
const BOUQUETS = ["25", "31"];
const TRIAL_HOURS = 6;
const APP_NAME = "RX Purple";
const APP_ACCESS_CODE = "1085";
const WHATSAPP_NUMBER = "5599985053472";
const RX_ICON = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wCEAAYGBgYHBgcICAcKCwoLCg8ODAwODxYQERAREBYiFRkVFRkVIh4kHhweJB42KiYmKjY+NDI0PkxERExfWl98fKcBBgYGBgcGBwgIBwoLCgsKDw4MDA4PFhAREBEQFiIVGRUVGRUiHiQeHB4kHjYqJiYqNj40MjQ+TERETF9aX3x8p//CABEIAMMBAgMBIgACEQEDEQH/xAAxAAACAwEBAAAAAAAAAAAAAAAAAQMEBQIGAQADAQEBAAAAAAAAAAAAAAAAAgMBBAX/2gAMAwEAAhADEAAAAvNDOp0MBdKZmd7iHo6Z8+5MqZ9h1MSzHXSLLGhEExc5GlxDMORiiAzEMAAAAAACY6OuvJ0ArUNylHt1M5r2skjWByEJCDMA6DkvTG5T1G7ZRsVdKCljinI0iiawAMwAAACwdPttwdoJJK0ZsnPJNWlNmRLchwyptCJtr9yzbtBWLjblXbkamjF5npS5T3nd/NG7xyc+IWK+YgEAAAAOxFNYgG+WDAbXqweletGhZsdnfStYy5+X0k+RdVzH2vOpD2UmJIPQwvX5yysaeV3e9/GWPKPVeWOcuRiKhgIYAAwAA2ut0vccdVutnJlHu90LNbefey+TjXcdzr6pfM7/AJ7k57XofN6W7JHAel0W4FkedzvYyPRBn5vpPOLnIyUUMBDAANAAHNDu0pDl7mDWuhF3E6TzGXjX+el0vPj7FXgjTuc6TbxX577rScUL0lkrc3lXLmh4hK1Q74niAkoAAADAYAAfofO2qU3sn0ONS8E1Dp03PMauZBe93zd830HeAa06py121kdkp1temYunNnS36rOPZghz1RkooDAAAABiNGIB9cm7ubvipui2lSvyUbJL1LnhBHt03ana1odeaQo43VTRuYnldqn61E8llbFiaYD9jhG5ia0QC4AAAAAAAANPRTw67N7DzveGP7DNrVr20s+CdJ7BlPXnl8ruyjoQZrrTSmzYavcv4zTLM2dHmZ/PSjzIYuoYCABAGAAAAGvlehval1DQptmbO7hPXr1oLUv95rlPnVqbFaUOaXCTtWsvpCe/jXq01Mqvxmc9dz4tUulKUi6BSLoGcByc4AABhJ1CmJYjrBDYcnZu8Po0kIkw101OTsbeSSR2isXdmls6nPlM3SjJykIwJCMCEDlgAAAAAANGnT5bawN0B6AGgzvd56nlrSO/Ur1rrZlfiSd8LmEOjkQ6OQOjkBAKoAAAAAABowNGw3Rg2kgU2dB1Xj5CCLkERchJUgRQBQAAAD//xAAC/9oADAMBAAIAAwAAACEABmZ6EXEEemg/oAAA02fwEpgIeGQIRTLLLnUDLgXm6rIqWOH774ACJZ/mOXKLSf0LDDD74oHOtvtmeE8vLHHE895Lr8bKgEnN6AAADPO2DFRQQKITT7Awww88RHeFRB6Hg0g7/wD/ADjqlAxj4y2PYZIwgjvvqCzrEC2/SwlJSAggAItSDwKJQt206nPPAggANikugQw9PBcssgAAAAHw4nHAHXnQggv/xAAC/9oADAMBAAIAAwAAABAEGosCrYxKX4oXkMMPDC9qxhuQJX2bcrPPMobTJwJujGoPu+D777LIvAyQUOfvAYprzzz31bzC2vUqREVxXPHH/wDZolJF0bFX2hgwwwxxv7PRmGHuAGc7999MMA2DrgPQkCYQA999++f0FhcyxAL1r7CCO8883cYmSeL/ALQpdvPPPKEsWtptVyFJQ3PPMsoALSNuDJN33l/vvgAAAvHQovYYnwYPvvv/xAA8EQACAQMCBAIGCAUDBQAAAAABAgMABBEFEhMhMVEiQQYUUmFxsRAgMoGRocHhFSNikqIzU1QWQrLR8f/aAAgBAgEBPwDh1w6trcu4AFDFqgSNN834hae0mmkJuJufXb1IHwFPJZW/JYy5Hc/+qfUro8k2oP6RTz3En255G+JoqKZaKcqKVj6vqz+ya9Wf2TVnGEBwcEDxN7NPDcyHnL6tAOqj/Vf49qubmNIxFCAqD8z3NO+TW7NKjucKpJ7AUIWJxuQHszhfnSafIeZZPuYH5UdOBXKup/L51cW5j6iiKI+pw4v+Wn91cOL/AJaf3U1+kSrHD5f93c093I/VjRkLHFIhkwVdCD/UKCJF9iAzv3LqqfPJpZ7wrhvVoh7AXd+AoXEgTnf7fftAH5kVLcIR4ryGb+l8fqTVjeW9pdkx7omzhkzuU/cav2067gZpNttLz2MT4Hx2PajGvlLEfhItTRPGcOMZGR9TimuKaDnNDnSr6uyGRGDOdqcvM0k9vp9oAB4VHKpvSOKTk0Kqfe4qEpfkrwVIPPPUGruE2oKOzGNdvI+SscEVFpsFwzBn8Q8gOoPQ1Nprm4iQ7i2cAjqQP1FHR4EQzXbjCjp5KOwoiNrpI4IBvJ8KrzYDuffV40kshLrgjwhewFbTW01tNYFYFRrmrS0jtbN7+4XIUfy07k1ou+8kkubjxHdy5ef7CtYsJpbZeBGXcuPDkDAHxr/pW9dizHBJ7L+jGrK1ttHtszOC23AA5n4Dua1aW4uGyybXn5hPZVelaDFczXMOYztHXy8Pelto1OQorX9XlM7wJEU2MQA3cedejcd0lyZcFuJlWz7gTWpeOZ5Cm0s7ZXtg4+jl3rl3+m0RAryOfCi7jXpNdBYbW1TsCffnlWmQ3MNvDHG20EBjy5nPT8q1++urRYBHMykDc575OBWn3S3tskiFQ2MMMdDXpBp93az5jldo35rk5+I+6tJsZrgbny0m3GT0RaX1XTLUkDw9Sx6sa0jXDfyTqQuQx4Y7gVrel+sKLoR+OP7ajmSB5j3irHUNtwqRrtYHn2ArUboT3Mzr9nccVuNbjW41uNbjVkUlLW7sAJVKZPkfKro29zCqzKVuLfqPMY6ij6V26rsWDY2MAnJ/StRllvLZXZwzPLzIBA9w51pOpSW8UiFwHjH9y1c39zdAq06bcggYJIIrTdZNpa8HhhzuPMAjP5VeyatqkrJHE+wcmboo/GrKGfTLoLIy5K7xg9qf0kmJUq0YHmCH/RankjlE80A2Hb1wQBk+8D7q2bVArFbRWPpUsMEdRzFI+l6isE7ytHdRAAgdeXzFXV7otxb8O49XMi8hlhn8uYNRHTUfKLLt9oOJAMfKjb6JM6sZ2QnsQf8AxzSxaNAMx3CP7zISB8cAUb/DErfLtA/04kRP8nLU2vGLBGxiDy3MXPyIq9urieETusbSyS+DAyAgGSaeN3WNjIsfhAY52gt7hVupdtolZiOe05qWudc651trbSnFWkO+7V1GTGCwHcj7P51daVcWk0Mfq5llkGdu3dQ0NVu7S0yFZ4y0uOwFPpTNq8lpFE2wcskHHMczVno6ve6huC8O2XB+NWNq+o3awKigBjuPuFQaRdPqz24gIgVhucrywOxNWljbNJqcwA4UGVXtkLk1/CrWPSba5mdxvALOoDbd1RNpEaNw5ZpJTgISqjBHT7NTBSzFOmTiuHXDrh1gVgU1ejwRZjLIDgN5D2f3NXHpBOl/KhuODC3NMrzGOXaoNTH8U4stw+3mOJg8gam15o5hw9RDIBgcifxwKTVYEinQXLfzmZnAQ+ImvRsxWyvNLnc65HInr/8AKn1uYRTxy3cnEDHaoB6Huag1C3jsnhM8uXUl12nxMe5zWkaootuG900WByGM4/HNT38Z3pGzSOx5HJ2qfa8qg0+aTaAPvNDR4/Of/H96/g8X+/8A4/vX8Hi/3/8AH9/pJqK9uYFKR7Cp8mUGnMtzIZJsFvcMChAvahbJ2oW6dqju7+JQimMqOm5AfnSwBmLvzYkkmhbIfKodNMhGBXBtbNgpQyzn7MSdfie1NPLBCeKVErDkidEB+Zo3Z9qvWz3r1w9zWaz9KHFKaBzQ50BUcbOcAEmodPkxlhj41xLeJMCQDlz2dfxqXUIoVZYECA9SOp+Jqe7ZyctXGNcY1xj9UdaXpS0tWaq0vMA1gJENoA+FSsx3ZJqT7NSU/wBT/8QAOREAAgEDAgUABgcIAwEAAAAAAQIDAAQREiEFEzFBURQgImFxgQYQFTJikaEjQlJTkrHR4TM0csH/2gAIAQMBAT8A01pq3i1sBikeGxTAj5s5Gydh/wCqnhvbp9d3LpHZT0HyppbKAEIhkbydhUl/cNsmlB4VaeSV/vSsfiaI+oqPqPq6GrQ1WUTFgE2bG7fwitMUWP2vKQfexvK/xP7tXl2JCVQaU8Ux+oAscAE0ltO5wE395C/3ocLu/wCWP6gaewmUZKYp4ytEUR6mmP8AnD860p/OH516YY05cRwO58007t1NAkkAChBIwyuCPiKFtKB7Ns0h8nZf0pUvMe3Jyl/hVd/yFLnScXs+3XJ0j9Wp55VH/d5n4HOR+pNWfEI7eRsoQD94A7H5f4q7isJoTIkul87au/z7ijGfI/MUwIO49TVWqs0KtLYpLEZVK6yAgxuS1XTW9pbBE9lIlofSiEje2b+sVaTwcUVxyVIGM5ANcWshZTDS504BUE5xUFlbXiamPtAe0AKuuEzLdRxKrMGOFPu8GoeFW0MZeUg6Ru3YVdzRyTiC3i31YGBlquGdpG1LpK+zp8Y2rBrBrB+tBUEcVlbC7lQNId4kIyB21NXBLhmlmuZsyOTtnyf8VxXn3NlIkajUxHU42r7Jm/fdQfiCK4csdhbkgkZxqbz7hXGpp5pkaQY1qCq5zhe24rgksyXOoj9npw5O23ajegt7NcV4rcF2gVSir56mvo7txJWkAKkHJPnrXGSr8QuXVdIZzt8NvWs4Vd/a6AEn4CvpIvJlhhB3IJPy2FW0lxGFjQ6QN9hvvXEbu6gihAlbU2SfgKg588KTQhcdwB0Pg1xK1uomDvrwemTtt2FWVq068yZ8BdgT2Fc2zgi2Ryi+7HzJNWnFUmWVfRcsCSuDj2avEa8UOYQrxr26sPHyqOU8wKg077nwKuJudNI3k1vW9b/XYOnNEbnCupUnxkYzXE5Le4tUd/8AljIBHf31DxmxifV6G2rtlhXFLhrtEmyCS2nYEBQOgrg/FGsRI2x2wyHv4NXXGpb1HjkWMRHtjJrh/ErSCLlTWrS6WOGBx+Ywd6vrm64hKVihIjU4CqNqsxJa3QLEKV9og+KX6R2WxS2iUd9RbPywK4hcWk80k1tHyyRuvUZ74NAVpFaRWkfWCRuOopb61kEMjgiaPGHHXbs3kVxHiFtdAZSNWA3V8dfcQc0DDrxy3+Tgj9a5dmzANI6k+NLf2NQR8LjIJeR/mKa+hiJMRXHZQiL+ZYyVPxO7lUgyqq+ATQV3/cV3J27gCsM7dQMVyX6atWOoGaI9YVbRNJOoRct2Hk9q4hw57WWGKMa3Iy2BneprCxE9jDkFtJaXHgDpT2Im4vy1iKQjGSRtpAqO3tUv7wsFMcKhVHk4zViGvrxEkICAlj4wKWDPFsBSLdW66diBUctqlzeyxRAqAFB+A3pIOGpwuJ3EgdsM7xgE7/GhccMgtbgJzZSw9lnA2PyrqTWk1pNaT6nA4OZcO5YIqKSWPapuJSx3cyRyry8kKxGRt3q2vJEvUmM3tZwXq74pO0+r0tHXG2FI/wDgpb2QRyoJB7edXs9c1wa1Vo5ZpJRGMY37mmvp+XInOK7nAA3IqG9kjtZIUmwrg6hpznNcLvmiiI9KEekeyGXOTV5xG5uQUeYuCc4H3c1DZyPgBa+zfx19m/j/AE/3X2b+P9P9+osjqMAKRnO4okuxJAHuAxQUUIxXLWlkkXSNKHHkZpY8nJrlCo7QudqgsIoiDIpeTG0S9T/gVPciCMoNIcjBC7hR49599eknzXpJ816S3n1QaB9RFJIGKisnxlsKPxHFRz2luv3tTe6p+JsVKxgIp64708zMTk1zK5lcz1hS0OlRffFYCpsMVL1p6bpR6ep//8QAQBAAAQMCAwQFCQYFBAMAAAAAAQACAwQREiExBRNBUSIyYXGRFBUjMEJSYoGxIDNAcqHRBkNT4fAQgpKiJETB/9oACAEBAAE/AvshNaoocrnIDipKprOjEP8AcjicbkoMQgNrnJEwN437kZxwYjK8/wBld3M/h2hAMjF3eCfJJMezgFFSSP0ajFBF13XPIJ1TbqNDU5zjmTf8UAgcHeoKaSZ/E3Qo6ambeXM8lU1hd0Rk33QnH1dvW2VlZWQy71TQYszkOJRrWRNwQ5dvEqSpc/UpzvthpOgTNnVj9IXLzRWcWrzZPxa7wXm9/wAQ+SOzjwePopKSVnC/ciPV5rNZrNRtGrtE+cnIaIvV/sgE5ALdNH3klv1W9pmdWLF+ZecJh1XBv5RZeV1Dv5jyt7Uc5F5TMP5jlDtWrZ/MuottwPbaWOyniikG8p3/ACT2k9YKRhb3eqxM7ViZ2rEztWJnanP+zFGZXtYOJT9iTt9sLzVL/lkdnzaB1gvNjvePghs08nn5LyOePqsYO9qfNVAhr3OCZQTzNxxyYwhsqr+NP2TPrgPgE+7Dbgo5nxuDmFMqqaeElzbSBO2ZO8ZNyK8x1PajsaoGt/0UkbG3s4m34DZ8V3A9qqpt4ewKyb3phPNNxpk0jeKrKdlRE58fRkGdua2dVGnlwu6jsj+6DyF5Q0auW1KQYscfVfp38kxjnOsFQUrGBsj9Bm0czzKfWD3kyolkPRHzK2jtEyehjd0eJ5p5AGEevp6ZrulKcLf1KbBFFTYm8rItUcQzcdALo11QXH05HJecKofzlQ7TMj93MBno5SPsVBJ6QKrs2a45kWVFLvo90T0mjLtCIwldGSN0btD+iigwEmRgGf8AzPPuT5S7ioYnSGwVbX4WmCHq8TzUTXPKkY6Nxa710cTYxjf4JsrpZhyCkmcGtjvog8cVVVGCifb2+iimsc42aLqlpd0RJJw+vJOkLiVB6KGSd2jRl2lSOLjdU8zmFrm9ZuY/ZSTMkjbK3RwRnKMpKj6Wug4qo2hlu4cmc+JRN1FCRDE/3gqyM2Y/nl4etgZ7bvkqh5VE3O/+ZIuLiUETTuY1ssWLDpnbVYqZvVh/7Fb4DSMeJKL5JFFAxnTqH4G8uJW0Kpk0IEYswaDmrXUML3EWHcsoYd1iuSbnl8lf/SoEjo2YOpy+JFBt7LEI4KZh92/itomI0UNtcR9ZGwvcGjipG2dh4NUz8UhKjIjhN+7xzQl5NTXPcpHwNm3JB/NfinANNisQ7VPJLgbJC4NYcnZaFOe8u6V7reOIwqGmLrZdw5pzgwYWfN37KyEWXy04qyjewXa/qu1CqqUxu59vvDmmjpAeKkndI8uKqpbsiZyH19WFsmHFLj90JsZdIRzBTBd4ClvhjZ8/+SAVMy8g7FO7HI53M3ULt8yx6zR4hYFCcBsRdpycOxVdMWu+VweYVNBiIuO4f/e5SzsDcDPm7n/ZYjyROBuJ/wAm80J377ecVK0GzmnolYVEd4zcuP5DyP7KZjmE5Wzz71HzTzd3qwtiyWkc33gpbskuOBRh/wDJfycfqnNxOKigLuCkpzDTSvI1Fh81J1ioHkOFtRomRiVokboeHIplEXcFJQPdCWcRmwphcWuj0e09Mc+1btPwU7cTxn7LVLK6R2JyGqpXYhuzo7q96EBJtZGkeBfCVNFvWEkdIDPtH7p/oxbw9bTSljwU3DVMxt19odqrnyQTNDdQvLan3/0CbtGrGkqbtKeSzJTiapB0yswU2skiHoja+vehtWu/rledK0/zijUzGQSX6XNCvrPe/wCqlfLK+7rkplNIeCkhwDM58lHIGxu/zNDadYPbKO2awjrlec6y/X/RSyl7em0XJy9aDYqhqHRvDgf7p9VTVDSMg/kVL0SeiEWU54FvcvJf6dQ09/RXkk/uE9oz+idE7kt2/kUIpORUVFUO0aVDsaY9c4U+go4fvKlPqKGPqMLu9PrHuFsmjwTnAnmoNi7+Nr2yWW0KIUZDd4XEi/JXKueazOvrmS4cuC3hPam0W0XtBb0mnjdeZat2uAfNT7FrIm4hZ3cqWnmqJCxhzT6DaMTC5zuiNc1SvnnlEbTmjR7SYCb2H5lTt2jUsxMccPaUNm7Qd1p2+Kk2XOakQb1pcRf5Jv8AD0ntTAJv8P01ulI66rKA0cwzu3gVS+ipYW/CtrvMta4DPQKn2FK4B0rsAXmOjtkTfvVds51KebfX0sZkmaO1B7Y2tYOAspNvyNmcN2MIcvLAQ08wqXBFV1UvaAPmtpVl6R4DtclsRvpny+636qvqD5HN25eKhfuIYouQU22DHI5gjvbjdbPqDNJUVRFtGALaFfJFADGbEuVBtKeVku8N8Nv1VW/fw2P9Rn6lOqbvsDxsqXAJpKlw6RccPYqmqqDF6G2I8SQLeKo6iujltM67De/SBVTUCWGQdl0dT67ZQDZDKfZzTqtzsVtbKOlkxh0nRb/nBNmu+/DXuC3u8bit1nEqZkssbWsF87lQXp4cF+k43KlkMgpma3kxeC3znyap5xOJ5lQyGKkiZ72fiqnHO2MZZFRgQswg3N8ysdnRstpd7kzW/IFNfeGHPgnyOAbhiL+a3kh/9N/gVNJI1ljDhxo6+ui6FN+Y/RXY1uJ5OZtksdKB96T2WU1RiGFgs3696o5YgMEl7cLKaSkZo9x7LWW/pzbULyiEzgnFhayw5p89Lu3hjXFxFs00YnKW+K1tMlvaZsha5rxblzUlVEPumZ+85U0sYe90uLPkp6il3TmxY7kcVTz4BhcLtQNPrvHD/avKaNkdi+R6qZ95azbAaBBWVlZWVlb7bdQhC2zAXtFmj91XlmJrGuDg1v6lMe0ahOdfQWUUgacxdSTQuzEZ8Vj+Fbz4Qt5lbC1UTMU7O/6IxRDpGZmqkf6Uu1zTpC7gE2S2WEFGUnLC1MdhK8ogLLbs+KL2+yzxWZ1QamRZXOiv8Sv8Sv8AEr/Er/F9uNzWvBdeyMjCb9JPLT1QfsWVlZWTHsa05G6D4uIcjmSVZWVlZWQao4S5R0GFmOXJv1VRJfIZDkrq6urq/wCBsrfZsg1U9G+Q5BNbS0gu6znclWVrpj2IuV1dXV1f8NZRxOecgmRRR/eH5BSVxw4WdFqkmc5Fyurq6urq/wCEDSeCEPvEBDct4XRqToNOxGQouV/xIAQAtoiSj63/xAApEAEAAgEDAwIGAwEAAAAAAAABABEhMUFRYXGBkaEQMLHB0fAgQOHx/9oACAEBAAE/If4iXSxUahOCWwl5n0iQhXVWO7QmCOVr6zUb+j8wOl5fxN+Dsi2ref6wS+E93QasICUdHQiuRn1Ev3j4E86vqxG0uX/f7V0MYL+mGsJulhjjwtrPoHmKsfk18FSvl3l5eXi0EW7QdSUpru5XVjEYv8n6RekzfnFfWUl0+ZX9BBpep+Ew7XcZsHEbq5TH5V82XzZfNl82a6obw7SOhEfhv4PwfsPQhlh0mUOJ939ipSovoP1Ki/X+sd7yDDZneJGnwtyyZ7u0dW90tJL3O87xfOrf5XVjq+idX0TqxZpgNpf8Ho+xN4zkx+JQ5Su/5Sn2EV+Y3/bfn4PkxyG4V1bg1t03PFQLZdz73U3H0fmV1Vgt8PmHNXsuMBEhOtQmjNUml+s6Hs/MJUAN/wDqAWhVoV7P87ly5cv+PXWng1mp8B4l1xMNh5iN/rKDV9Zoq8w2aNjpX7y+jgHhdIQ1m0CYqyL0b/wgs879KgtZLH6RtA627RkVhqmnpE1lf+aGdbfp0PnEz34T7kY6mLOkySpQtK+ke6d2Jtm9yBm9oVT4gocTEXrLXIXuiZntr9+3wt8gPI0fEEYDIu6N3HRE8+Ewsrddppn0nrOF46wTsnzCE3C7P7xCXdDtLlKOR2f3Sa9BAA3ID3/yK2WQrgLmMdZpfh+Uar1g0vR6yXFravmLxS903jevFcPEA4m4SytVkVtM2zc/TiK7ZUnWrxCUtEH5RCACWDRyxeFywW3S7023fmJXLBHMZNX2Jwn9eYOEz19krEi1dg/FQwIGbbEcfrT3MMk5PtGqzOGUux4hvswXiGipYfuP0lrp1Iy7pUTROFrW9iPyiXmKoNXTr01lFlDoRHRoE3vIn0Z/oRyj2JlTlDpC6RAmSBui8RuFJA9u9Y0Ut15hQt9Yxmb0P1g5iZhaovp0TPWMts3ZZHMax2glXSfxtLiUasO7+rg2tDPQTdIoDgI1ji7zlH5a+pqvmKMz6nWLSaOTtHqmBffh4r4eZlmT4mVbvy6wu7T9NIzY0n1H+InNf0vk3iKsdfuI1kLpFYbHEW6T17/7Okr72X1OIMojZn28Q6IeIN25fR7t4SYHBuDaHNjBFZ9/mBddiDRj9CZwNQFeXpLkG8UoXpE6XAabjHpE5ZLjqYHsJokswR+gfbWOY7gfgINgBefl6vSMktfgF1HTsdvMzRvipZFHaO4OMrJ8dEGx7NHrD5ZAY117SgI2Ft+tIYaHenMR1R+nEXyehBkrvSotH7maomSNe0cO8Js+COqXwRmqpVQ+0F/hE9z1iOteAmnR1Mxgq3Y4G8cv2yVl9mawfojJFcQV3+bQO0zMeFwZZUezl7R0qjio3lvLx6MU2k8WT9veV2+lfraDws8SjSDtII5fYWVqo6syOhsZmGb50+0fBTsYQcFply5ef8iv6WBOow53rOQvf5rGusraYoNXnWGsAwh90Zs07SrDN7ftKs5Fz0iPgbVdDsxGdtLj1oFr0dmauJV4cd2AYH76MuELraB4jfbszWZyMTNRcyRc5p7x28QITRNnWX16taYOqaPzkgj3B6zQoL0QLq46tRINAaesAYAegJtg5cZj119oQ6S/F4Bp3mtMU4eWZSfSqfSaTJdXXrCy0l4+8oX0bWXRBLUKPShiDYPabf3HhvCdW+aN8pWXlLSxtTHDtR4mNGnztAEv4RXkKt1jA8lt1bWYv1g5dCNjF+GJTQFWwztVx3wwUbqtCyM0yEDJam689IvLj6wHVqaQDbmXbVXFpHsGni6jiRT0hVH1iRPFi+xGVlpe8ohHZd34holjpw1Ct9dJlb4VKlSpXyLYL0cO3+2J2gA+qNr2qv1h2DvZpAjXLWovvHMXws95knSyDf1hRo6isoJJMNKL3jicsOGChh0jUsN135QGl4ZH0MRk3Sr6tdYkzH6KznaHkZ10jtB21fSZwHAUe8QLJi69dYPmgG5U3+qeejvCXsln67TVVljCOIDa5EKDpFeMta6vSXtQvglcsOqN8G1DpM2epzNoDpFGC6n/ACENC+CJoD0Y2Uk3i1gHnKZ7V/Ct2T3n6E7k7k7k7n8yAW4JYmphxQ5uVKlfxAzbe5oEA2nzNOVxD+ObYtggZIvXsg4FGAbfN/Ur5D8EPjUIvhkVl7R7No5z0EZf7QCEAB14CZ21kOicR92WmVjMf7IGntjf6n0nLPq0e0q6HDA9o6Ixi5f9d20GEE5UTH4MY/I//8QAKRABAAIBAwMDBQEBAQEAAAAAAQARITFBUWFxkRCBoSAwscHR8PFA4f/aAAgBAQABPxCpUqVA9UA2zVUPVhuhB/G7d2bjZgX0daLho+26ao8F3zG9bZu+IU0vAH9Z+dJGJKlRIkr7dSpUr1GoTeX+yHWf2gZnV6s73jp1Zjqfhp30T/Rkeh7Ay9k6or5hlSvpqVEiSpX2alSpXoO1jNup/kywbVmDysvqdWNjomV601fT7jK9GX6MqHpssp6J6P2gD/EV/wDYutWPgP29JpHtf7IfRxCliy4+l9QaAXcEwvNCMQe8Q/b9GNvc2KS5hOPJDnOqIPj0hier9X/UZ/1Gf9Rn/UY7rB+hyyv+29uryvPobDF+hZdUvUlQD4/w6Rm0Wh9PW2k/yxYpTPyfH6WhcqVW0+bMc1JPLME2C6Wj3595uroc/wCRIkfr/wCT6iF/zZo+C/Z6xm5cuHaGq9uplCldZ/Qxre6JhZ61G73c2Ays7kBrxMfhuHK6U8sJk9o8S50Gcgr5Y8BIn8FO16ooNdk2Q2zRqfk7R+aXV6SqHjfB5TmO8Nte2GqMQ08Mhkwr+WRS0JzezB+2EYegR2d7lWa8wnkuOqMVea09o/pyA0o3Mh8wpDGFPUhtOTh+xQmPXNk0TmEMJtegW8d9Yq6ak4BqXggQf3GrbZi+BcXagMxXoTeyH5Uot/EVGO6af4ZifVcuXLgwhBMGwYot4NkWWqTy5Ve+WaGdMYEUOZZKXRUC8GCCzz6fJNL0Bn1SOe6WFsCkiQigGuUTIyl2f1i0CN5xUVzovqpbZUN+g8qWyy6OnVg/RDYUZ0A3WG6rXVmCR0XPE6TOw/JzElSpUqVLly5cIIJ3o9p1/iZFnc32fMEy3NRul75t6IGAv8KYwmSPsl2+0JJ+6XxL7Z5uHGmrvSwmTi1zVepvZBN07uCthi9Xe4SrzIeS4gh+AwhrSg8sRarpdXf4m6irocTTeQDVtTNP5lA+2Ev2f1H2jfMYlNpZ0Voe9Amw9GvTfTJor4XYo6T7/wBcV9rVg+GmJuwzB0GBPwy6ECbF01a4pacVkbqadl05XBDIjDN/69u/oC2RoIayr2F2bghgiVTtDnkHzHwPatifyAQX9uIMQQA5g7HYOy6nn4gviK4DQPESzcpb+x9UEX+n9ECECtBqQ6YGUjXmugsd4JVFo9ukPOI7ivzBA/VjwKFW1gt1hNUbNh5bsu4HBPJvbeURSaRQnFt+c3NUpwuFUs0k3Os3+kQqm5pd466oUrSkUaAHO1ICwMmf4zpKUjANAUHiCG1scZkUuXLly/qWtYL9swkMPYw+Fq6SGqWo0N3e8vRsenYbxUcZR39TtVLFzlFjd/f0BBd+fJ31QVU8Bb1r9oS84GwE5dvkxuNarh8Wcbwd+aCTZ0eFc8Pzl+7c20GvFYl6L22rr42SvTLpCAjdGc3w8JY+gO3uneuOZZlvldo9G+eTvH6rly5cUrhEDzUU6MC1K8rJa6Ozq7TTcbnbb0og+QWem8LO0KB3w1E2XniHbS15CTLkm0WteLXCLeU5u3ozwbejE2DaYfw5Wz4PY4JYCajiBUrVDndsV0wadhh8DlFDspdSfk7kdktdSsGTRnVj6VKlSpcuXLilhZZXBWGDv0S/lupesSaJhVhVTLLdoi6C9n8EQEA1i1oYB+yvTdiCDkh5rpIB3A0T8IvT2kMysCU4QZmnwktrZ1+NCYf1RPxAUCbLDumPbWIHKHSdNJ9XdJgu8VIo7wrKQAb1ezZ4lfbJ54dpRqWnYPvCeAwc6Clu9IkZ/vzS7PiMkyqTyV+cAE51PvLKFv6o/UP1EymiBF21/BIbNBZUeFaX5u6weE7SQsq67stDAOkyD+Xra4I2LJlGf96B0ktrQ6liR+0QQcfxHUlzDADQlv2z0TpIPy6S76yGHyQ8GjM74XFs5xE6EVXL1Oz5g23yAxFdPtDlewnhlr8QI2b/AKgMU3bryOsF9dSQ5yS69cphMEzqfgpEyK4MLvqARj9o9YB8ld1U0QSeyp0HfMga2tagDeVKQHBM8Xr/AEKwxo7/ADqo/KdZllEYLjXUkeU2A8CMV9cXK0wQF5yUVbiAlQKkWHKqIA4j9OTMsQPgowCcZuD3sssR40SFlCG2BeQxMfftKj9MIDexGVKlSpX0noy7jb++hgPvIAVWKveV4y+7egWvMo3mrgAeDEQUvD4sswdAjCVMEUpBGKcxZiwjZbhzhjRDXM0KzFFUuOgYL7Sm/wC8XPmbsMD2gk+b1RqnErd2dtwZiRaFd72T82irUVG1tPmCDD5DJKVyyTHboxM125ILcVu5LEZYiGGl47RPtguXbUqQhyNQsie5A5NELGlveoVApd1fyowcW0bNoVpjg3hnlqit1Y1DELs35JhKRXpTfLdCAcujrO07JCMcVm4D9aP1EaWVuRKMOCgqM2aYiP3AB6Yjw2zCd+5eV2gtC5dOhQnY26KL5IfexwWvKqLqKUUJ7OcDlSuoswQikpKSkp9TEpa3cMayVxdWwc0jxT08LZpdShMX22oXbGb8sBCrQafMT2zd+9Rtx7qsOMK8v7FKGFWlnzL7C3XRhcfQ1E1Rd8RsoqbY1Y+IIHamfMJI7S5/DAEDyh+VmSFuAMfabD7JC3AblvE3YbW6dtpoR0qE8uJY0RWA2H20ku5DZekejeyrKOxcGdQvXPaoSfV+tc1DnLrOrL6HqP7FkIdHB9IiLJKhZDzDWfiMWRcVh+3lj9mL9EkJUIEqBE+hISoep5cBhHQnQj6vMSlmgcARv95xCH0pD0CVBNqdcJhUDrnm8X3dCJdNN9+ZiFv/AAwkAw9B+oJVZjp+4bI/C28RTvqXxOfli75xR4o371fZYuXLly/tkIQhCGpNSgWB5nJzlRP0xj9X/9k=";

// Limites contra abuso (memória do servidor; zera quando o servidor reinicia)
const MAX_PER_PHONE_PER_DAY = 1;
const MAX_PER_IP_PER_DAY = 5;
const trialsByPhone = new Map(); // telefone -> { day, count }
const trialsByIp = new Map(); // ip -> { day, count }
const credentialsByPhone = new Map(); // telefone -> { day, nome, username, password }

function today() {
  return new Date().toISOString().slice(0, 10);
}

function checkAndCount(map, key, max) {
  const day = today();
  const entry = map.get(key);
  if (!entry || entry.day !== day) {
    map.set(key, { day, count: 1 });
    return true;
  }
  if (entry.count >= max) return false;
  entry.count += 1;
  return true;
}

function peekCount(map, key) {
  const entry = map.get(key);
  if (!entry || entry.day !== today()) return 0;
  return entry.count;
}

function escapeHtml(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function randomDigits(length) {
  let out = "";
  while (out.length < length) {
    out += String(crypto.randomInt(0, 10));
  }
  return out;
}

function generateUsername() {
  // Ex.: teste482913 (entre 6 e 255 caracteres, como o painel pede)
  return "teste" + randomDigits(6);
}

function generatePassword() {
  // Senha forte e fácil de digitar: letras, números e um símbolo
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz";
  let pwd = "";
  for (let i = 0; i < 8; i++) {
    pwd += letters[crypto.randomInt(0, letters.length)];
  }
  return pwd + "-" + randomDigits(4);
}

async function fetchWithTimeout(url, options, timeoutMs = 20000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function panelLogin() {
  const body = new URLSearchParams({
    username: PANEL_USERNAME,
    api_key: PANEL_API_KEY,
  });
  const res = await fetchWithTimeout(`${PANEL_BASE_URL}/api/login/`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });
  const data = await res.json().catch(() => null);
  // A resposta pode vir em inglês (result/data) ou português (resultado/dados)
  const token =
    data?.data?.token || data?.dados?.token || data?.token || null;
  const ok =
    data?.result === "success" || data?.resultado === "sucesso" || Boolean(token);
  if (!res.ok || !ok || !token) {
    throw new Error("login_failed");
  }
  return token;
}

async function panelCreateTrial(token, { username, password, notes }) {
  const body = new URLSearchParams();
  body.set("create_custom_test", "1");
  body.set("username", username);
  body.set("password", password);
  body.set("reseller_notes", notes);
  for (const bouquet of BOUQUETS) {
    body.append("bouquets[]", bouquet);
  }
  const res = await fetchWithTimeout(`${PANEL_BASE_URL}/test/`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Authorization: `Bearer ${token}`,
    },
    body: body.toString(),
  });
  const data = await res.json().catch(() => null);
  return { status: res.status, data };
}


function findCredential(data, keys) {
  if (!data || typeof data !== "object") return null;
  for (const key of keys) {
    if (typeof data[key] === "string" && data[key]) return data[key];
    if (typeof data[key] === "number") return String(data[key]);
  }
  for (const value of Object.values(data)) {
    if (value && typeof value === "object") {
      const found = findCredential(value, keys);
      if (found) return found;
    }
  }
  return null;
}


async function panelGetClient(token, id) {
  const url = `${PANEL_BASE_URL}/clients/api/?get_clients&format=json&id=${encodeURIComponent(id)}`;
  const res = await fetchWithTimeout(url, {
    method: "GET",
    headers: { Authorization: `Bearer ${token}` },
  });
  return res.json().catch(() => null);
}

async function resolveCredentials(token, data, fallbackUser, fallbackPass) {
  let user = findCredential(data, ["username", "user_name", "usuario", "login"]);
  let pass = findCredential(data, ["password", "senha", "pass"]);
  const id = findCredential(data, ["client_id", "id"]);
  if ((!user || !pass) && id) {
    try {
      const client = await panelGetClient(token, id);
      user = user || findCredential(client, ["username", "user_name", "usuario", "login"]);
      pass = pass || findCredential(client, ["password", "senha", "pass"]);
    } catch {}
  }
  return { username: user || fallbackUser, password: pass || fallbackPass };
}

function pageShell(title, innerHtml) {
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<style>
  * { box-sizing: border-box; }
  body {
    margin: 0; min-height: 100vh; display: flex; align-items: center; justify-content: center;
    font-family: system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif;
    background: linear-gradient(160deg, #000000 0%, #1a0505 55%, #5a0a0a 100%);
    color: #fff; padding: 20px;
  }
  .card {
    width: 100%; max-width: 420px; background: rgba(0,0,0,.45);
    border: 1px solid rgba(255,255,255,.18); border-radius: 18px; padding: 28px 24px;
    box-shadow: 0 18px 50px rgba(0,0,0,.5);
  }
  h1 { margin: 0 0 6px; font-size: 28px; text-align: center; }
  h1 .tela { color: #ff2a2a; }
  p.sub { margin: 0 0 22px; text-align: center; color: #f3d9d9; font-size: 15px; line-height: 1.45; }
  label { display: block; margin: 16px 0 6px; font-size: 14px; font-weight: 600; }
  input {
    width: 100%; padding: 13px 14px; border-radius: 10px; border: 1px solid rgba(255,255,255,.3);
    background: rgba(255,255,255,.08); color: #fff; font-size: 16px;
  }
  input::placeholder { color: rgba(255,255,255,.55); }
  button {
    width: 100%; margin-top: 24px; padding: 15px; border: 0; border-radius: 12px;
    background: #e01e1e; color: #fff; font-size: 17px; font-weight: 700; cursor: pointer;
  }
  button:hover { background: #f02a2a; }
  .aviso { margin-top: 16px; font-size: 13px; text-align: center; color: #e8caca; line-height: 1.5; }
  .erro {
    background: rgba(224,30,30,.18); border: 1px solid rgba(255,120,120,.6);
    border-radius: 10px; padding: 12px 14px; font-size: 15px; line-height: 1.5; text-align: center;
  }
  .dados {
    background: rgba(255,255,255,.08); border: 1px dashed rgba(255,207,77,.7);
    border-radius: 12px; padding: 16px; margin-top: 18px; font-size: 17px; line-height: 1.9;
    word-break: break-all;
  }
  .dados b { color: #ff2a2a; }
  .ok { text-align: center; font-size: 40px; margin-bottom: 4px; }
  .copiar { width: auto; margin: 4px 0 10px 8px; padding: 7px 12px; font-size: 14px; border-radius: 8px; }
  .logo { display: block; width: 190px; max-width: 75%; margin: 0 auto 14px; border-radius: 14px; background: #fff; padding: 6px; }
</style>
</head>
<body>
  <main class="card">${innerHtml}</main>
</body>
</html>`;
}

function formPage(errorMessage = "") {
  return pageShell(
    "Super Tela IPTV — Teste grátis de 6 horas",
    `
    <img class="logo" src="/logo.jpg" alt="Super Tela IPTV">
    <p class="sub">Preencha abaixo e receba na hora seu teste grátis de <b>6 horas</b>, com canais, filmes e séries.</p>
    ${errorMessage ? `<div class="erro">${escapeHtml(errorMessage)}</div>` : ""}
    <form method="POST" action="/criar-teste" autocomplete="on">
      <label for="nome">Seu nome</label>
      <input id="nome" name="nome" type="text" placeholder="Ex.: Maria Silva" maxlength="80" required>
      <label for="telefone">Seu WhatsApp (com DDD)</label>
      <input id="telefone" name="telefone" type="tel" inputmode="tel" placeholder="Ex.: (99) 99999-9999" maxlength="20" required>
      <button type="submit">Criar meu teste de 6 horas</button>
    </form>
    <a href="https://wa.me/${WHATSAPP_NUMBER}" target="_blank" rel="noopener" style="display:block;margin-top:16px;padding:14px;border-radius:12px;background:#25d366;color:#fff;font-weight:700;text-align:center;text-decoration:none;">Chamar no WhatsApp</a>
    <p class="aviso">Um teste grátis por pessoa.<br>Planos: <b>R$ 35,00/mês</b> · <b>R$ 80,00/trimestre</b> · <b>R$ 240,00/ano</b>.</p>
    `
  );
}

function successPage({ nome, username, password }) {
  return pageShell(
    "Seu teste foi criado! — Super Tela IPTV",
    `
    <img class="logo" src="/logo.jpg" alt="Super Tela IPTV">
    <div class="ok">✅</div>
    <h1>Teste criado, ${escapeHtml(nome.split(" ")[0])}!</h1>
    <img src="${RX_ICON}" alt="RX Purple" style="display:block;width:84px;height:64px;object-fit:cover;margin:0 auto 10px;border-radius:12px;">
    <p class="sub">Seu teste de <b>${TRIAL_HOURS} horas</b> já está ativo. Baixe o aplicativo <b>${APP_NAME}</b> no seu aparelho e coloque estes dados, nesta ordem:<br><small>Funciona em: Smart TV LG e Roku, TV Box, TV Stick, celular Android e Windows. TV Samsung: chama no WhatsApp que ensinamos passo a passo.</small></p>
    <div class="dados">
      1) Código de acesso: <b id="codigo">${APP_ACCESS_CODE}</b>
      <button type="button" class="copiar" onclick="navigator.clipboard.writeText(document.getElementById('codigo').textContent);this.textContent='Copiado!'">Copiar código</button><br>
      2) Usuário: <b id="usuario">${escapeHtml(username)}</b>
      <button type="button" class="copiar" onclick="navigator.clipboard.writeText(document.getElementById('usuario').textContent);this.textContent='Copiado!'">Copiar usuário</button><br>
      3) Senha: <b id="senha">${escapeHtml(password)}</b>
      <button type="button" class="copiar" onclick="navigator.clipboard.writeText(document.getElementById('senha').textContent);this.textContent='Copiado!'">Copiar senha</button>
    </div>
    <p class="aviso">Tire um print desta tela agora para não perder os dados. É um teste grátis por pessoa: se sair sem guardar, não mostramos os dados de novo.<br>
    Gostou? Assine pelo WhatsApp: R$ 35,00/mês, R$ 80,00/trimestre ou R$ 240,00/ano.</p>
    <a href="https://wa.me/${WHATSAPP_NUMBER}" target="_blank" rel="noopener" style="display:block;margin-top:16px;padding:14px;border-radius:12px;background:#25d366;color:#fff;font-weight:700;text-align:center;text-decoration:none;">Chamar no WhatsApp</a>
    `
  );
}

function sendHtml(res, status, html) {
  res.writeHead(status, {
    "Content-Type": "text/html; charset=utf-8",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "no-referrer",
    "Cache-Control": "no-store",
  });
  res.end(html);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > 16 * 1024) {
        reject(new Error("body_too_large"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

function clientIp(req) {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.length > 0) {
    return forwarded.split(",")[0].trim();
  }
  return req.socket.remoteAddress || "desconhecido";
}

async function handleCreateTrial(req, res) {
  let params;
  try {
    params = new URLSearchParams(await readBody(req));
  } catch {
    return sendHtml(res, 400, formPage("Não consegui ler o formulário. Tente de novo."));
  }

  const nome = (params.get("nome") || "").trim().slice(0, 80);
  const telefoneRaw = (params.get("telefone") || "").trim();
  const telefone = telefoneRaw.replace(/\D/g, "");

  if (nome.length < 2) {
    return sendHtml(res, 400, formPage("Por favor, escreva seu nome."));
  }
  if (telefone.length < 10 || telefone.length > 13) {
    return sendHtml(
      res,
      400,
      formPage("Confira o WhatsApp: precisa ter DDD e número, ex.: (99) 99999-9999.")
    );
  }

  if (!PANEL_BASE_URL || !PANEL_USERNAME || !PANEL_API_KEY) {
    console.error("Faltam variáveis de ambiente do painel (PANEL_BASE_URL, PANEL_USERNAME, PANEL_API_KEY).");
    return sendHtml(
      res,
      500,
      formPage("O teste está temporariamente indisponível. Chame a gente no WhatsApp que criamos para você.")
    );
  }

  const ip = clientIp(req);
  const saved = credentialsByPhone.get(telefone);
  if (saved) {
    return sendHtml(res, 429, formPage("Você já usou seu teste grátis com este WhatsApp. Para continuar assistindo, chame a gente no WhatsApp e assine um plano: R$ 35,00/mês, R$ 80,00/trimestre ou R$ 240,00/ano."));
  }
  if (peekCount(trialsByPhone, telefone) >= MAX_PER_PHONE_PER_DAY) {
    return sendHtml(
      res,
      429,
      formPage("Você já criou um teste hoje com este WhatsApp. Amanhã pode criar outro, ou chame no WhatsApp para assinar o plano completo.")
    );
  }
  if (peekCount(trialsByIp, ip) >= MAX_PER_IP_PER_DAY) {
    return sendHtml(
      res,
      429,
      formPage("Muitos testes criados nesta conexão hoje. Tente amanhã ou chame a gente no WhatsApp.")
    );
  }

  const username = generateUsername();
  const password = generatePassword();
  const notes = `Teste site - ${nome} - WhatsApp ${telefoneRaw}`;

  try {
    const token = await panelLogin();
    let { data } = await panelCreateTrial(token, { username, password, notes });

    // Se o usuário gerado já existir, tenta uma vez com outro nome
    const failed = data?.result === "failed" || data?.resultado === "falhou";
    if (failed && /usu|user|login/i.test(String(data?.message || data?.mensagem || ""))) {
      const retryUsername = generateUsername();
      ({ data } = await panelCreateTrial(token, {
        username: retryUsername,
        password,
        notes,
      }));
      if (data?.result === "success" || data?.resultado === "sucesso") {
        checkAndCount(trialsByPhone, telefone, MAX_PER_PHONE_PER_DAY);
        checkAndCount(trialsByIp, ip, MAX_PER_IP_PER_DAY);
        const { username: shownUser, password: shownPass } = await resolveCredentials(token, data, retryUsername, password);
        credentialsByPhone.set(telefone, { day: today(), nome, username: shownUser, password: shownPass });
        return sendHtml(res, 200, successPage({ nome, username: shownUser, password: shownPass }));
      }
    }

    if (data?.result === "success" || data?.resultado === "sucesso") {
      checkAndCount(trialsByPhone, telefone, MAX_PER_PHONE_PER_DAY);
      checkAndCount(trialsByIp, ip, MAX_PER_IP_PER_DAY);
      const { username: shownUser, password: shownPass } = await resolveCredentials(token, data, username, password);
      credentialsByPhone.set(telefone, { day: today(), nome, username: shownUser, password: shownPass });
      return sendHtml(res, 200, successPage({ nome, username: shownUser, password: shownPass }));
    }

    console.error("Painel recusou o teste:", JSON.stringify(data));
    return sendHtml(
      res,
      502,
      formPage("Não consegui criar seu teste agora. Espere um minutinho e tente de novo, ou chame a gente no WhatsApp.")
    );
  } catch (err) {
    console.error("Erro ao falar com o painel:", err.message);
    return sendHtml(
      res,
      502,
      formPage("Não consegui criar seu teste agora. Espere um minutinho e tente de novo, ou chame a gente no WhatsApp.")
    );
  }
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://localhost");
    if (req.method === "GET" && url.pathname === "/") {
      return sendHtml(res, 200, formPage());
    }
    if (req.method === "GET" && url.pathname === "/logo.jpg") {
      const logo = fs.readFileSync(path.join(__dirname, "logo.jpg"));
      res.writeHead(200, { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=86400" });
      return res.end(logo);
    }
    if (req.method === "GET" && url.pathname === "/healthz") {
      res.writeHead(200, { "Content-Type": "application/json" });
      return res.end(JSON.stringify({ ok: true }));
    }
    if (req.method === "POST" && url.pathname === "/criar-teste") {
      return await handleCreateTrial(req, res);
    }
    return sendHtml(res, 404, formPage("Página não encontrada."));
  } catch (err) {
    console.error("Erro inesperado:", err);
    return sendHtml(res, 500, formPage("Algo deu errado. Tente de novo em instantes."));
  }
});

server.listen(PORT, () => {
  console.log(`Super Tela teste rodando na porta ${PORT}`);
  if (!PANEL_BASE_URL || !PANEL_USERNAME || !PANEL_API_KEY) {
    console.warn("ATENÇÃO: faltam variáveis PANEL_BASE_URL, PANEL_USERNAME ou PANEL_API_KEY.");
  }
});
