#include <stdio.h>

int main() {


    int sum1 = 0;
    for(int i = 0; i <= 10; i++){sum1+=i;} //for 문으로 1부터 10까지 합을 구함
    printf("For 문 : %d\n",sum1);

    int sum2 = 0, j = 0;
    while(j <= 10){ //while 문에서 j가 10 이하일때만 반복하도록 하여 합을 구함
        sum2 += j;
        j += 1;
    }
    printf("While 문 : %d\n",sum2);
    return 0;
}